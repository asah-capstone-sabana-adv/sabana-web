import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  MessageSquarePlus,
  Trash2,
  X,
  SendHorizontal,
  Loader2,
  Plus,
  Minus,
  PenLine,
  User,
  Package,
  ArrowLeft,
  ArrowRight,
  Search,
  CheckCircle2,
  ClipboardPaste,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  RotateCcw,
} from 'lucide-react';
import type { DetailedStockItem, OrderRecord } from '../../utils/systemDiagramLogic';
import type { ChatCandidate } from '../../types/chat';
import {
  calculateRentalDays,
  calculateRentalCosts,
  getDefaultRentalDates,
  type BookingDraft,
  type RentItem,
} from '../../utils/dashboardLogic';
import {
  createEmptyBookingDraft,
  resolveChatItemStock,
  toCreateOrderPayload,
  validateOrderDraft,
  type ValidatedBookingDraft,
} from '../../utils/orderValidation';
import { formatRupiah } from '../../utils/rentalAuth';
import { ordersApi } from '../../api/orders';
import { chatApi } from '../../api/chat';
import { classifyAiError, type ClassifiedAiError } from '../../api/aiError';
import {
  stepOrderedTab,
  useHorizontalSwipe,
} from '../../utils/swipeNavigation';
import { APPLE_SPRING_DEFAULT } from '../../utils/appleMotion';

const QUICK_ORDER_TABS = ['ai-extract', 'manual-walkin'] as const;

export interface MobileSampleChatOption {
  label: string;
  text: string;
}

interface MobileQuickOrderSheetProps {
  isOpen: boolean;
  initialTab?: 'ai-extract' | 'manual-walkin';
  resetSignal?: number;
  onClose: () => void;
  detailedStocks: DetailedStockItem[];
  sampleChats: MobileSampleChatOption[];
  onSaveBookingOrder: (order: OrderRecord) => void;
  onConfirmDirectWalkIn: (
    draft: ValidatedBookingDraft,
    tab: 'ai-extract' | 'manual-walkin'
  ) => boolean | Promise<boolean>;
  onShowToast?: (type: 'success' | 'error' | 'loading', message: string) => void;
}

export const MobileQuickOrderSheet: React.FC<MobileQuickOrderSheetProps> = ({
  isOpen,
  initialTab = 'ai-extract',
  resetSignal = 0,
  onClose,
  detailedStocks,
  sampleChats,
  onSaveBookingOrder,
  onConfirmDirectWalkIn,
  onShowToast,
}) => {
  const [sheetTab, setSheetTab] = useState<'ai-extract' | 'manual-walkin'>(initialTab);
  const [rawChatInput, setRawChatInput] = useState('');
  const [hasExtracted, setHasExtracted] = useState(false);
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [aiFailure, setAiFailure] = useState<ClassifiedAiError | null>(null);
  const [aiDraftMeta, setAiDraftMeta] = useState<{
    confidence?: 'high' | 'medium' | 'low';
    warnings: string[];
    manualFromFailure?: boolean;
    requestId?: string;
  }>({ warnings: [] });
  const [showRawChatRef, setShowRawChatRef] = useState(true);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});

  const [aiDraft, setAiDraft] = useState<BookingDraft>(() =>
    createEmptyBookingDraft()
  );

  const [walkInDraft, setWalkInDraft] = useState<BookingDraft>(() =>
    createEmptyBookingDraft()
  );
  const [walkInStep, setWalkInStep] = useState<1 | 2 | 3>(1);

  const quickOrderSwipeHandlers = useHorizontalSwipe({
    onSwipeNext: () => {
      const next = stepOrderedTab(QUICK_ORDER_TABS, sheetTab, 'next');
      if (next) {
        setSheetTab(next);
        setIsPickerOpen(false);
      }
    },
    onSwipePrev: () => {
      const prev = stepOrderedTab(QUICK_ORDER_TABS, sheetTab, 'prev');
      if (prev) {
        setSheetTab(prev);
        setIsPickerOpen(false);
      }
    },
    enabled: isOpen,
  });

  const extractedCardRef = useRef<HTMLDivElement>(null);
  const aiTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = aiTextareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [rawChatInput, sheetTab]);

  useEffect(() => {
    if (isOpen) {
      setSheetTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (resetSignal <= 0) return;
    if (sheetTab === 'ai-extract') {
      setRawChatInput('');
      setHasExtracted(false);
      setAiFailure(null);
      setAiDraftMeta({ warnings: [] });
      setAiDraft(createEmptyBookingDraft());
      onShowToast?.('success', 'Draf Ekstraksi WA AI dikosongkan.');
    } else {
      setWalkInDraft(createEmptyBookingDraft());
      setWalkInStep(1);
      onShowToast?.('success', 'Form Kasir Walk-in direset.');
    }
  }, [resetSignal]);

  useEffect(() => {
    if (isOpen && sheetTab === 'ai-extract' && hasExtracted) {
      extractedCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [isOpen, sheetTab, hasExtracted, aiDraft]);

  const activeDraft = sheetTab === 'ai-extract' ? aiDraft : walkInDraft;

  const rentalDays = useMemo(
    () => calculateRentalDays(activeDraft.pickupDate, activeDraft.returnDate),
    [activeDraft.pickupDate, activeDraft.returnDate]
  );

  const costs = useMemo(
    () => calculateRentalCosts(activeDraft.items, rentalDays),
    [activeDraft.items, rentalDays]
  );

  const filteredPickerStocks = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return detailedStocks;
    return detailedStocks.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.brand.toLowerCase().includes(q)
    );
  }, [detailedStocks, pickerQuery]);

  if (!isOpen) return null;

  const formatItemFlagLabel = (flag: string): string => {
    switch (flag) {
      case 'QUANTITY_MISSING':
        return 'Jumlah belum disebut';
      case 'LOW_CONFIDENCE':
        return 'Skor rendah';
      case 'UNMATCHED_ITEM':
        return 'Belum cocok stok';
      default:
        return flag.replace(/_/g, ' ').toLowerCase();
    }
  };

  const handleRunExtract = async () => {
    if (!rawChatInput.trim()) {
      onShowToast?.('error', 'Tempel percakapan WhatsApp pelanggan terlebih dahulu.');
      return;
    }
    setAiFailure(null);
    setIsAiProcessing(true);
    try {
      const parsed = await chatApi.extractChat(rawChatInput);
      const defaultDates = getDefaultRentalDates();
      const syncedItems: RentItem[] = parsed.items.map((item, index) => {
        const matched = resolveChatItemStock(item, detailedStocks);
        const flags = Array.isArray(item.flags) ? item.flags : [];
        const isQtyMissing =
          item.qty === null ||
          item.qty === undefined ||
          flags.includes('QUANTITY_MISSING');
        const numericQty = isQtyMissing ? 0 : Math.max(1, item.qty as number);
        const topCandidates = item.candidates?.slice(0, 3);

        return {
          id: `ai-mob-${Date.now()}-${index}`,
          equipmentId: matched?.id,
          variant: item.size,
          name: matched?.name || item.matchedName || item.rawName,
          rawName: item.rawName,
          qty: numericQty,
          qtyMissing: isQtyMissing,
          flags,
          candidates: topCandidates,
          pricePerDay: matched?.rentalPricePerDay || 0,
          price3Day: matched?.price3Day,
          availableStock: matched?.stockReady || 0,
          warning: !matched
            ? `Belum cocok dengan stok: ${item.rawName}. Pilih kandidat atau alat di bawah.`
            : isQtyMissing
              ? 'Jumlah sewa belum terbaca — isi jumlah terlebih dahulu.'
              : item.needsReview ||
                parsed.confidence === 'low' ||
                (item.confidence !== undefined && item.confidence < 0.5)
                ? `Perlu dicek: ${item.rawName}`
                : undefined,
        };
      });

      setAiDraft({
        customerName: parsed.customerName || '',
        customerPhone: parsed.customerPhone || '',
        customerOrigin: parsed.customerOrigin || '',
        pickupDate: parsed.pickupDate || defaultDates.pickupDate,
        returnDate: parsed.returnDate || defaultDates.returnDate,
        paymentMethod: undefined,
        guaranteeType: undefined,
        items: syncedItems,
        notes: parsed.notes || '',
      });
      setAiDraftMeta({
        confidence: parsed.confidence,
        warnings: parsed.warnings || [],
        manualFromFailure: false,
        requestId: parsed.requestId,
      });
      setHasExtracted(true);
      if (syncedItems.length > 0) {
        onShowToast?.('success', 'Chat WA berhasil diekstrak. Periksa draf sebelum disimpan');
      }
    } catch (error) {
      const classified = classifyAiError(error);
      setAiFailure(classified);
    } finally {
      setIsAiProcessing(false);
    }
  };

  const handleOpenManualFromFailure = () => {
    setAiFailure(null);
    setAiDraft(createEmptyBookingDraft());
    setAiDraftMeta({
      confidence: 'low',
      warnings: [],
      manualFromFailure: true,
    });
    setShowRawChatRef(true);
    setHasExtracted(true);
  };

  const handleSelectCandidate = (rentItemId: string, candidate: ChatCandidate) => {
    const matchedStock = detailedStocks.find((s) => s.id === candidate.itemId);
    if (!matchedStock) {
      onShowToast?.('error', `Alat "${candidate.name}" tidak ditemukan di stok gudang.`);
      return;
    }
    setAiDraft((prev) => ({
      ...prev,
      items: prev.items.map((it) => {
        if (it.id !== rentItemId) return it;
        return {
          ...it,
          equipmentId: matchedStock.id,
          name: matchedStock.name,
          pricePerDay: matchedStock.rentalPricePerDay,
          price3Day: matchedStock.price3Day,
          availableStock: matchedStock.stockReady,
          warning: it.qtyMissing
            ? 'Jumlah sewa belum terbaca — isi jumlah terlebih dahulu.'
            : undefined,
        };
      }),
    }));
  };

  const showValidationErrors = (errors: string[]) => {
    onShowToast?.('error', errors[0] || 'Draf pesanan belum lengkap.');
  };

  const handlePasteFromClipboard = async () => {
    try {
      if (!navigator.clipboard?.readText) {
        onShowToast?.('error', 'Tempel manual di area teks (Ctrl+V / tahan lama).');
        return;
      }
      const clip = await navigator.clipboard.readText();
      if (!clip.trim()) {
        onShowToast?.('error', 'Clipboard masih kosong.');
        return;
      }
      setAiFailure(null);
      setRawChatInput(clip);
      onShowToast?.('success', 'Chat WhatsApp ditempel dari clipboard.');
    } catch {
      onShowToast?.('error', 'Akses clipboard ditolak. Tempel langsung di area teks.');
    }
  };

  const handleUpdateQty = (itemId: string, delta: number) => {
    const updater = (prev: BookingDraft): BookingDraft => ({
      ...prev,
      items: prev.items.map((it) => {
        if (it.id !== itemId) return it;
        if (it.qtyMissing) {
          if (delta <= 0) return it;
          return {
            ...it,
            qty: 1,
            qtyMissing: false,
            flags: it.flags?.filter((f) => f !== 'QUANTITY_MISSING'),
            warning: it.equipmentId ? undefined : it.warning,
          };
        }
        return {
          ...it,
          qty: Math.max(1, it.qty + delta),
          qtyMissing: false,
        };
      }),
    });
    if (sheetTab === 'ai-extract') setAiDraft(updater);
    else setWalkInDraft(updater);
  };

  const handleSetQtyDirect = (itemId: string, rawValue: string) => {
    const trimmed = rawValue.replace(/\D/g, '');
    const updater = (prev: BookingDraft): BookingDraft => ({
      ...prev,
      items: prev.items.map((it) => {
        if (it.id !== itemId) return it;
        if (!trimmed) {
          return {
            ...it,
            qty: 0,
            qtyMissing: true,
          };
        }
        const parsedQty = Math.max(1, Number.parseInt(trimmed, 10) || 1);
        return {
          ...it,
          qty: parsedQty,
          qtyMissing: false,
          flags: it.flags?.filter((f) => f !== 'QUANTITY_MISSING'),
          warning:
            it.equipmentId && it.warning?.startsWith('Jumlah sewa')
              ? undefined
              : it.warning,
        };
      }),
    });
    if (sheetTab === 'ai-extract') setAiDraft(updater);
    else setWalkInDraft(updater);
  };

  const handleRemoveItem = (itemId: string) => {
    const remover = (prev: BookingDraft): BookingDraft => ({
      ...prev,
      items: prev.items.filter((it) => it.id !== itemId),
    });
    if (sheetTab === 'ai-extract') setAiDraft(remover);
    else setWalkInDraft(remover);
  };

  const handleAddEquipment = (stock: DetailedStockItem, variant?: string) => {
    if (stock.stockReady <= 0) {
      onShowToast?.('error', `Stok Ready ${stock.name} sedang kosong.`);
      return;
    }
    const newItem: RentItem = {
      id: `mob-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      equipmentId: stock.id,
      variant,
      name: stock.name,
      qty: 1,
      pricePerDay: stock.rentalPricePerDay,
      price3Day: stock.price3Day,
      availableStock: stock.stockReady,
    };
    const adder = (prev: BookingDraft): BookingDraft => ({
      ...prev,
      items: [...prev.items, newItem],
    });
    if (sheetTab === 'ai-extract') setAiDraft(adder);
    else setWalkInDraft(adder);
    setIsPickerOpen(false);
    onShowToast?.('success', `${stock.name}${variant ? ` (${variant})` : ''} ditambahkan.`);
  };

  const handleSaveBooking = async () => {
    const validation = validateOrderDraft(activeDraft, detailedStocks);
    if (!validation.valid || !validation.data) {
      showValidationErrors(validation.errors);
      return;
    }

    try {
      const newOrder = await ordersApi.createOrder(
        toCreateOrderPayload(validation.data, {
          source: sheetTab === 'ai-extract' ? 'chat-ai' : 'offline-walkin',
          fallbackNotes:
            sheetTab === 'ai-extract'
              ? 'Hasil ekstraksi WA AI via Mobile.'
              : 'Booking walk-in via Mobile.',
        })
      );

      onSaveBookingOrder(newOrder);
      if (sheetTab === 'manual-walkin') {
        setWalkInDraft(createEmptyBookingDraft());
        setWalkInStep(1);
      }
      onClose();
    } catch (error) {
      onShowToast?.(
        'error',
        error instanceof Error ? error.message : 'Gagal menyimpan booking.'
      );
    }
  };

  const handleConfirmWalkIn = async () => {
    const validation = validateOrderDraft(activeDraft, detailedStocks);
    if (!validation.valid || !validation.data) {
      showValidationErrors(validation.errors);
      return;
    }

    const ok = await onConfirmDirectWalkIn(validation.data, sheetTab);
    if (ok) {
      if (sheetTab === 'manual-walkin') {
        setWalkInDraft(createEmptyBookingDraft());
        setWalkInStep(1);
      }
      onClose();
    }
  };

  return (
    <section
      aria-label="Tambah Pesanan Mobile"
      {...quickOrderSwipeHandlers}
      className="space-y-3.5"
    >
      {/* Top 2-Tab Segmented Control */}
      <div
        role="tablist"
        aria-label="Metode Tambah Pesanan"
        className="w-full grid grid-cols-2 p-1 rounded-full bg-[#E4DED2] dark:bg-[var(--sabana-surface-muted)] border border-black/5 dark:border-[var(--sabana-border)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={sheetTab === 'ai-extract'}
          onClick={() => {
            setSheetTab('ai-extract');
            setIsPickerOpen(false);
          }}
          className={`apple-pressable relative min-h-[38px] px-3 rounded-full text-[12px] font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${sheetTab === 'ai-extract'
            ? 'text-[#FFFFFF] font-semibold'
            : 'text-[#5C5B58] dark:text-[var(--sabana-ink-secondary)] hover:text-[#141414]'
            }`}
        >
          {sheetTab === 'ai-extract' && (
            <motion.span
              layoutId="quick-order-tab-pill"
              transition={APPLE_SPRING_DEFAULT}
              className="absolute inset-0 rounded-full bg-[#141414] shadow-xs"
            />
          )}
          <MessageSquarePlus
            className={`relative z-10 w-3.5 h-3.5 shrink-0 ${sheetTab === 'ai-extract' ? 'text-[#E7E1CE]' : 'text-[#5C5B58]'
              }`}
          />
          <span className="relative z-10">Sabana AI</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={sheetTab === 'manual-walkin'}
          onClick={() => setSheetTab('manual-walkin')}
          className={`apple-pressable relative min-h-[38px] px-3 rounded-full text-[12px] font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${sheetTab === 'manual-walkin'
            ? 'text-[#FFFFFF] font-semibold'
            : 'text-[#5C5B58] dark:text-[var(--sabana-ink-secondary)] hover:text-[#141414]'
            }`}
        >
          {sheetTab === 'manual-walkin' && (
            <motion.span
              layoutId="quick-order-tab-pill"
              transition={APPLE_SPRING_DEFAULT}
              className="absolute inset-0 rounded-full bg-[#141414] shadow-xs"
            />
          )}
          <PenLine className="relative z-10 w-3.5 h-3.5 shrink-0" />
          <span className="relative z-10">Kasir Walk-in</span>
          {walkInDraft.items.length > 0 && (
            <span
              className={`relative z-10 px-1.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums leading-none ${sheetTab === 'manual-walkin'
                ? 'bg-[#5A402D] text-[#FFFFFF]'
                : 'bg-[#141414] text-[#FFFFFF]'
                }`}
            >
              {walkInDraft.items.length}
            </span>
          )}
        </button>
      </div>

      {/* =============================================================== */}
      {/* TAB 1: EKSTRAKSI WA AI (Warm Ivory Editorial + Dark Action Dock) */}
      {/* =============================================================== */}
      {sheetTab === 'ai-extract' && (
        <div className="flex flex-col min-h-[calc(100dvh-8.75rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] justify-between gap-4">
          <div className="flex-1 space-y-4">
            {/* Input State: Contoh Cepat + Open Canvas Textarea */}
            {!hasExtracted && !isAiProcessing && (
              <div className="space-y-4">
                {sampleChats.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11.5px] font-semibold text-[#57534E] mg-on-backdrop px-0.5">
                      Contoh Cepat
                    </div>
                    <div className="flex items-stretch gap-2.5 overflow-x-auto scrollbar-none pb-0.5">
                      {sampleChats.map((sample, idx) => {
                        const isSampleActive =
                          rawChatInput.trim().length > 0 &&
                          rawChatInput.trim() === sample.text.trim();
                        const previewSnippet =
                          sample.text.split('\n').find((line) => line.trim())?.trim() ||
                          'Ketuk untuk muat contoh';
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setRawChatInput(sample.text);
                              onShowToast?.('success', `Contoh "${sample.label}" dimuat.`);
                            }}
                            className={`min-w-[160px] max-w-[245px] rounded-[16px] px-3.5 py-2.5 text-left transition-all cursor-pointer border shrink-0 ${isSampleActive
                              ? 'mira-pill-gradient border-[#666533]/40 text-[#141414] shadow-[0_2px_10px_rgba(102,101,51,0.12)]'
                              : 'mira-ambient-card border-black/[0.06] hover:border-black/20 text-[#141414]'
                              }`}
                          >
                            <div className="text-[12.5px] font-bold whitespace-nowrap truncate">
                              {sample.label}
                            </div>
                            <div className="text-[11px] text-[#6E6A63] truncate mt-0.5">
                              {previewSnippet}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="pt-1 space-y-3">
                  <textarea
                    ref={aiTextareaRef}
                    rows={6}
                    aria-label="Tempel percakapan WhatsApp mobile"
                    value={rawChatInput}
                    onChange={(e) => {
                      if (aiFailure) setAiFailure(null);
                      setRawChatInput(e.target.value);
                    }}
                    placeholder="Tempel atau ketik chat WhatsApp pelanggan di sini..."
                    className="w-full min-h-[168px] rounded-[20px] bg-[#FFFFFF] border border-black/10 px-4 py-3.5 text-[14px] text-[#141414] placeholder-[#57534E] shadow-[0_6px_18px_rgba(20,20,20,0.05)] focus:outline-none focus:border-[#141414] resize-none leading-[1.6] max-h-[260px] overflow-y-auto"
                  />

                  {aiFailure && (
                    <div
                      role="alert"
                      className="rounded-[18px] border border-[#FECACA] bg-[#FEF2F2] p-3.5 space-y-2.5 text-[#141414]"
                    >
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <p className="text-[12.5px] font-semibold text-[#991B1B] leading-snug">
                            {aiFailure.message}
                          </p>
                          <div className="text-[10.5px] font-mono text-[#7F1D1D]/75 tabular-nums">
                            ID: {aiFailure.requestId}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {aiFailure.retryable && (
                          <button
                            type="button"
                            onClick={handleRunExtract}
                            className="min-h-[34px] px-3.5 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-[#FFFFFF] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Coba lagi</span>
                          </button>
                        )}
                        {aiFailure.kind !== 'validation' && (
                          <button
                            type="button"
                            onClick={handleOpenManualFromFailure}
                            className="min-h-[34px] px-3.5 rounded-full bg-[#FFFFFF] hover:bg-[#F5F2EC] border border-black/12 text-[#141414] text-[12px] font-semibold cursor-pointer transition-colors"
                          >
                            Isi manual
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Scanning State */}
            {isAiProcessing && (
              <div className="space-y-3 pt-2">
                {rawChatInput.trim() && (
                  <div className="rounded-[18px] bg-[#FFFFFF] border border-black/8 px-4 py-3 text-[12.5px] text-[#57534E] leading-[1.5] whitespace-pre-line line-clamp-4">
                    {rawChatInput.trim()}
                  </div>
                )}
                <div className="rounded-[20px] bg-[#141414] text-[#FFFFFF] p-4 space-y-2.5 overflow-hidden relative shadow-[0_12px_28px_rgba(20,20,20,0.18)]">
                  <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#FF6B68]">
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>Memindai chat WhatsApp pelanggan...</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden relative">
                    <div className="absolute inset-y-0 w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#E63C3A] to-transparent sabana-ai-scan-beam" />
                  </div>
                  <p className="text-[11.5px] text-[#D6D4CE]">
                    Membaca nama penyewa, tanggal sewa, dan mencocokkan stok gudang...
                  </p>
                </div>
              </div>
            )}

            {/* Extracted Result State */}
            {hasExtracted && !isAiProcessing && (
              <div className="space-y-3.5 sabana-ai-bubble-in">
                {rawChatInput.trim() && (
                  <div className="rounded-[16px] bg-[#FFFFFF]/90 border border-black/8 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setShowRawChatRef((prev) => !prev)}
                      className="w-full px-3.5 py-2 flex items-center justify-between gap-2 text-[11.5px] font-semibold text-[#4A463F] cursor-pointer"
                    >
                      <span>Teks Chat Pelanggan</span>
                      {showRawChatRef ? (
                        <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                      )}
                    </button>
                    {showRawChatRef && (
                      <div className="px-3.5 pb-2.5 text-[11.5px] text-[#57534E] leading-[1.5] whitespace-pre-line max-h-28 overflow-y-auto border-t border-black/6 pt-2">
                        {rawChatInput.trim()}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 px-0.5">
                  <div className="flex items-center gap-1.5 min-w-0 text-[12.5px] font-semibold text-[#141414] truncate">
                    {aiDraft.items.length === 0 || aiDraftMeta.confidence === 'low' ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#14B8A6] shrink-0" />
                    )}
                    <span className="truncate">
                      {aiDraft.customerName || 'Pelanggan'} &middot; {rentalDays} Hari &middot;{' '}
                      {aiDraft.items.length} Alat
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setHasExtracted(false);
                      setAiFailure(null);
                    }}
                    aria-label="Kembali ke input chat"
                    title="Ubah chat input"
                    className="w-7 h-7 rounded-full bg-[#FFFFFF] border border-black/10 text-[#57534E] hover:text-[#E63C3A] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div
                  ref={extractedCardRef}
                  className="bg-[#FFFFFF] border border-black/8 shadow-[0_6px_18px_rgba(20,20,20,0.05)] rounded-[20px] p-4 space-y-3.5 overflow-hidden"
                >
                  <div className="flex items-center justify-between pb-2.5 border-b border-black/8">
                    <div className="flex items-center gap-1.5 text-[13px] font-bold text-[#141414]">
                      {aiDraft.items.length === 0 || aiDraftMeta.confidence === 'low' ? (
                        <AlertTriangle className="w-4 h-4 text-[#D97706]" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-[#E63C3A]" />
                      )}
                      <span>
                        {aiDraftMeta.manualFromFailure
                          ? 'Isi Pesanan Manual'
                          : 'Hasil Ekstraksi Pesanan'}
                      </span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F4F1EB] text-[11px] font-semibold text-[#57534E] tabular-nums">
                      {rentalDays} Hari
                    </span>
                  </div>

                  {aiDraftMeta.warnings.length > 0 && (
                    <div className="rounded-[12px] border border-[#FCD34D] bg-[#FEF3C7]/70 px-3 py-2 space-y-1 text-[11.5px] text-[#92400E]">
                      {aiDraftMeta.warnings.map((warn, idx) => (
                        <div key={idx} className="flex items-start gap-1.5 leading-snug">
                          <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] shrink-0 mt-0.5" />
                          <span>{warn}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                    <div className="min-w-0">
                      <label className="block text-[11px] font-semibold text-[#141414] mb-1">
                        Nama Pelanggan
                      </label>
                      <input
                        type="text"
                        aria-label="Nama Pelanggan WA Mobile"
                        value={aiDraft.customerName}
                        onChange={(e) =>
                          setAiDraft({ ...aiDraft, customerName: e.target.value })
                        }
                        className="w-full min-w-0 max-w-full h-10 px-2.5 py-2 rounded-[10px] bg-[#F4F1EB] border border-black/8 focus:bg-[#FFFFFF] focus:outline-none focus:border-[#141414] text-[12px] font-medium text-[#141414]"
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="block text-[11px] font-semibold text-[#141414] mb-1">
                        No. WhatsApp <span className="text-[#E63C3A]">*</span>
                      </label>
                      <input
                        type="text"
                        aria-label="Nomor WA Mobile"
                        value={aiDraft.customerPhone}
                        onChange={(e) =>
                          setAiDraft({ ...aiDraft, customerPhone: e.target.value })
                        }
                        placeholder="08xx (wajib diisi)"
                        className={`w-full min-w-0 max-w-full h-10 px-2.5 py-2 rounded-[10px] border focus:bg-[#FFFFFF] focus:outline-none focus:border-[#141414] text-[12px] text-[#141414] placeholder-[#78716C] tabular-nums ${!aiDraft.customerPhone.trim()
                          ? 'bg-[#FEF3C7]/60 border-[#F59E0B]/55'
                          : 'bg-[#F4F1EB] border-black/8'
                          }`}
                      />
                      {!aiDraft.customerPhone.trim() && (
                        <p className="text-[10px] text-[#B45309] mt-0.5 leading-tight">
                          Nomor HP wajib diisi pegawai
                        </p>
                      )}
                    </div>
                    <div className="min-w-0">
                      <label className="block text-[11px] font-semibold text-[#141414] mb-1">
                        Tanggal Ambil
                      </label>
                      <input
                        type="date"
                        aria-label="Tanggal Ambil WA Mobile"
                        value={aiDraft.pickupDate}
                        onChange={(e) =>
                          setAiDraft({ ...aiDraft, pickupDate: e.target.value })
                        }
                        className="w-full min-w-0 max-w-full h-10 px-2.5 py-2 rounded-[10px] bg-[#F4F1EB] border border-black/8 focus:bg-[#FFFFFF] focus:outline-none focus:border-[#141414] text-[11px] text-[#141414] tabular-nums"
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="block text-[11px] font-semibold text-[#141414] mb-1">
                        Tanggal Kembali
                      </label>
                      <input
                        type="date"
                        aria-label="Tanggal Kembali WA Mobile"
                        value={aiDraft.returnDate}
                        onChange={(e) =>
                          setAiDraft({ ...aiDraft, returnDate: e.target.value })
                        }
                        className="w-full min-w-0 max-w-full h-10 px-2.5 py-2 rounded-[10px] bg-[#F4F1EB] border border-black/8 focus:bg-[#FFFFFF] focus:outline-none focus:border-[#141414] text-[11px] text-[#141414] tabular-nums"
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="block text-[11px] font-semibold text-[#141414] mb-1">
                        Asal Kota <span className="text-[#E63C3A]">*</span>
                      </label>
                      <input
                        type="text"
                        aria-label="Asal Kota WA Mobile"
                        value={aiDraft.customerOrigin || ''}
                        onChange={(e) =>
                          setAiDraft({ ...aiDraft, customerOrigin: e.target.value })
                        }
                        placeholder="Contoh: Sleman"
                        className="w-full min-w-0 max-w-full h-10 px-2.5 py-2 rounded-[10px] bg-[#F4F1EB] border border-black/8 focus:bg-[#FFFFFF] focus:outline-none focus:border-[#141414] text-[11px] text-[#141414] placeholder-[#78716C]"
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="block text-[11px] font-semibold text-[#141414] mb-1">
                        Pembayaran <span className="text-[#E63C3A]">*</span>
                      </label>
                      <select
                        aria-label="Metode Pembayaran WA Mobile"
                        value={aiDraft.paymentMethod || ''}
                        onChange={(e) =>
                          setAiDraft({
                            ...aiDraft,
                            paymentMethod: (e.target.value || undefined) as BookingDraft['paymentMethod'],
                          })
                        }
                        className="w-full min-w-0 max-w-full h-10 px-2 py-2 rounded-[10px] bg-[#F4F1EB] border border-black/8 focus:bg-[#FFFFFF] focus:outline-none focus:border-[#141414] text-[11px] text-[#141414]"
                      >
                        <option value="">Pilih...</option>
                        <option value="Tunai">Tunai</option>
                        <option value="Transfer">Transfer</option>
                        <option value="QRIS">QRIS</option>
                      </select>
                    </div>
                  </div>

                  {/* Item Terdeteksi */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-bold text-[#141414]">
                        Alat Disewa ({aiDraft.items.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsPickerOpen((prev) => !prev)}
                        className="px-3 py-1 rounded-full bg-[#FCEAE9] border border-[#E63C3A]/25 text-[#E63C3A] text-[11.5px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isPickerOpen ? 'Tutup' : 'Tambah Alat'}</span>
                      </button>
                    </div>

                    {isPickerOpen && (
                      <div className="p-2.5 rounded-[14px] border border-black/10 bg-[#FAF8F5] space-y-2 max-h-44 overflow-y-auto">
                        {detailedStocks.map((stock) => {
                          const activeVar =
                            stock.variants && stock.variants.length > 0
                              ? selectedVariants[stock.id] || stock.variants[0]
                              : undefined;
                          return (
                            <div
                              key={stock.id}
                              className="p-2.5 rounded-[12px] bg-[#FFFFFF] border border-black/8 space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="text-[12px] font-semibold text-[#141414] truncate">
                                    {stock.name}
                                  </div>
                                  <div className="text-[11px] text-[#57534E] tabular-nums">
                                    {formatRupiah(stock.rentalPricePerDay)}/hr &middot; Ready{' '}
                                    {stock.stockReady}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  disabled={stock.stockReady === 0}
                                  onClick={() => handleAddEquipment(stock, activeVar)}
                                  className="px-3 py-1.5 rounded-full bg-[#141414] hover:bg-[#262626] disabled:opacity-40 text-[#FFFFFF] text-[11px] font-semibold shrink-0 cursor-pointer transition-colors"
                                >
                                  + Pilih
                                </button>
                              </div>
                              {stock.variants && stock.variants.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {stock.variants.map((v) => (
                                    <button
                                      key={v}
                                      type="button"
                                      onClick={() =>
                                        setSelectedVariants((prev) => ({
                                          ...prev,
                                          [stock.id]: v,
                                        }))
                                      }
                                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border cursor-pointer transition-colors ${activeVar === v
                                        ? 'bg-[#FCEAE9] text-[#E63C3A] border-[#E63C3A]/40'
                                        : 'bg-[#F4F1EB] text-[#57534E] border-black/8'
                                        }`}
                                    >
                                      {v}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {aiDraft.items.length === 0 ? (
                      <div className="p-3.5 rounded-[14px] border border-dashed border-[#F59E0B]/55 bg-[#FEF3C7]/45 text-[12px] text-[#78350F] text-center space-y-2">
                        <div>AI belum bisa membaca barang, isi manual.</div>
                        <button
                          type="button"
                          onClick={() => setIsPickerOpen(true)}
                          className="px-3 py-1 rounded-full bg-[#141414] text-[#FFFFFF] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Pilih Alat Gudang</span>
                        </button>
                      </div>
                    ) : (
                      <div className="divide-y divide-black/8 border border-black/8 rounded-[14px] bg-[#FAF8F5]">
                        {aiDraft.items.map((it) => (
                          <div key={it.id} className="px-3 py-2.5 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-[12px] font-semibold text-[#141414] truncate">
                                  {it.name}
                                </div>
                                <div className="text-[11px] text-[#57534E] tabular-nums">
                                  {it.equipmentId
                                    ? `${formatRupiah(it.pricePerDay)}/hari`
                                    : 'Belum cocok stok'}
                                  {it.variant ? ` · ${it.variant}` : ''}
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  aria-label={`Kurangi ${it.name}`}
                                  disabled={Boolean(it.qtyMissing) || it.qty <= 1}
                                  onClick={() => handleUpdateQty(it.id, -1)}
                                  className="w-7 h-7 rounded-full bg-[#FFFFFF] border border-black/10 disabled:opacity-40 flex items-center justify-center text-[#57534E] hover:text-[#141414] cursor-pointer transition-colors"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  aria-label={`Jumlah ${it.name}`}
                                  value={it.qtyMissing ? '' : String(it.qty)}
                                  placeholder="Isi"
                                  onChange={(e) => handleSetQtyDirect(it.id, e.target.value)}
                                  className={`w-9 h-7 rounded-[8px] border text-center text-[12px] font-semibold tabular-nums focus:outline-none ${it.qtyMissing
                                    ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E] placeholder-[#B45309]'
                                    : 'bg-[#FFFFFF] border-black/10 text-[#141414]'
                                    }`}
                                />
                                <button
                                  type="button"
                                  aria-label={`Tambah ${it.name}`}
                                  onClick={() => handleUpdateQty(it.id, 1)}
                                  className="w-7 h-7 rounded-full bg-[#FFFFFF] border border-black/10 flex items-center justify-center text-[#57534E] hover:text-[#141414] cursor-pointer transition-colors"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Hapus ${it.name}`}
                                  onClick={() => handleRemoveItem(it.id)}
                                  className="p-1.5 text-[#78716C] hover:text-[#E63C3A] cursor-pointer transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Flags & Per-Item Warning */}
                            {((it.flags && it.flags.length > 0) || it.warning || it.qtyMissing) && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {it.qtyMissing && !(it.flags || []).includes('QUANTITY_MISSING') && (
                                  <span className="px-2 py-0.5 rounded-md bg-[#FEF3C7] border border-[#F59E0B]/45 text-[#92400E] text-[10px] font-semibold">
                                    Jumlah wajib diisi
                                  </span>
                                )}
                                {(it.flags || []).map((flag) => (
                                  <span
                                    key={flag}
                                    className="px-2 py-0.5 rounded-md bg-[#FEF3C7] border border-[#F59E0B]/45 text-[#92400E] text-[10px] font-semibold"
                                  >
                                    {formatItemFlagLabel(flag)}
                                  </span>
                                ))}
                                {it.warning && (
                                  <span className="text-[10.5px] text-[#B45309] leading-tight">
                                    {it.warning}
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Top Candidates (max 3, sorted by confidence) */}
                            {it.candidates && it.candidates.length > 0 && (
                              <div className="space-y-1 pt-0.5">
                                <div className="text-[10px] font-medium text-[#6E6A63]">
                                  Kandidat cocok (ketuk untuk pilih):
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {it.candidates.slice(0, 3).map((cand) => {
                                    const isSelected = it.equipmentId === cand.itemId;
                                    const isLowScore = cand.confidence < 0.55;
                                    return (
                                      <button
                                        key={cand.itemId}
                                        type="button"
                                        onClick={() => handleSelectCandidate(it.id, cand)}
                                        className={`px-2.5 py-1 rounded-full border text-[10.5px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${isSelected
                                          ? 'bg-[#141414] border-[#141414] text-[#FFFFFF]'
                                          : `bg-[#FFFFFF] hover:bg-[#F4F1EB] border-black/12 text-[#141414] ${isLowScore ? 'opacity-65' : ''
                                          }`
                                          }`}
                                      >
                                        <span className="truncate max-w-[140px]">{cand.name}</span>
                                        <span className="font-mono text-[9.5px] opacity-75 tabular-nums">
                                          {Math.round(cand.confidence * 100)}%
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Bottom Summary & Action Pills */}
                  <div className="rounded-[16px] bg-[#FAF8F5] border border-black/8 p-3.5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-semibold text-[#57534E]">
                        Total Sewa ({rentalDays} Hari)
                      </span>
                      <span className="font-display text-[17px] font-extrabold text-[#141414] tabular-nums">
                        {formatRupiah(costs.total)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleSaveBooking}
                        className="min-h-[42px] px-3.5 rounded-full bg-[#E63C3A] hover:bg-[#D43331] text-[#FFFFFF] text-[12.5px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                      >
                        <span>Simpan Booking</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmWalkIn}
                        className="min-h-[42px] px-3.5 rounded-full bg-[#141414] hover:bg-[#262626] text-[#FFFFFF] text-[12.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#FF6B68]" />
                        <span>Langsung Diambil</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom-Pinned Dark Charcoal Action Dock (menggantikan posisi bottom nav saat di Tambah Pesanan) */}
          {!hasExtracted && (
            <div className="sticky bottom-[max(0.5rem,calc(env(safe-area-inset-bottom)-0.15rem))] z-20 pt-1">
              <div className="rounded-[24px] bg-[#141414] text-[#FFFFFF] p-2.5 flex items-center justify-between gap-2 shadow-[0_12px_28px_rgba(20,20,20,0.22)]">
                <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                  <button
                    type="button"
                    onClick={handlePasteFromClipboard}
                    className="min-h-[38px] px-3 rounded-[16px] bg-white/10 hover:bg-white/16 text-[#F6F4F1] text-[12px] font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5 text-[#FF6B68]" />
                    <span>Tempel WA</span>
                  </button>
                  {rawChatInput.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setRawChatInput('');
                        setAiFailure(null);
                      }}
                      className="min-h-[38px] px-3 rounded-[16px] bg-white/8 hover:bg-white/14 text-[#C8C4BE] text-[12px] font-medium whitespace-nowrap cursor-pointer transition-colors"
                    >
                      Bersihkan
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isAiProcessing || !rawChatInput.trim()}
                  onClick={handleRunExtract}
                  aria-label="Ekstrak chat WhatsApp mobile"
                  title="Ekstrak Chat dengan AI"
                  className="min-h-[40px] px-4 rounded-[16px] bg-[#E63C3A] hover:bg-[#D43331] disabled:bg-white/12 disabled:text-white/45 disabled:opacity-100 text-[#FFFFFF] text-[12.5px] font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer active:scale-95"
                >
                  {isAiProcessing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <SendHorizontal className="w-3.5 h-3.5" />
                  )}
                  <span>Ekstrak AI</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =============================================================== */}
      {/* TAB 2: KASIR WALK-IN (3-Step Progress Wizard)                   */}
      {/* =============================================================== */}
      {sheetTab === 'manual-walkin' && (
        <div className="space-y-3.5 pb-4">
          {/* Progress Stepper: 1. Data Pelanggan -> 2. Pilih Item -> 3. Konfirmasi */}
          <div className="bg-[#FFFFFF] border border-black/8 shadow-[0_4px_14px_rgba(20,20,20,0.04)] rounded-[18px] p-3 space-y-2.5">
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { step: 1 as const, label: 'Data Pelanggan' },
                  { step: 2 as const, label: 'Pilih Item' },
                  { step: 3 as const, label: 'Konfirmasi' },
                ] as const
              ).map(({ step, label }) => {
                const isDone = walkInStep > step;
                const isCurrent = walkInStep === step;
                const canJump = step < walkInStep;
                return (
                  <button
                    key={step}
                    type="button"
                    disabled={!canJump}
                    onClick={() => {
                      if (canJump) setWalkInStep(step);
                    }}
                    className={`flex flex-col items-center gap-1 py-1 px-1 rounded-[12px] transition-colors ${canJump ? 'cursor-pointer hover:bg-[#FAF8F5]' : 'cursor-default'
                      }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center transition-colors ${isDone
                        ? 'bg-[#141414] text-[#FFFFFF]'
                        : isCurrent
                          ? 'bg-[#E63C3A] text-[#FFFFFF] shadow-[0_2px_8px_rgba(230,60,58,0.28)]'
                          : 'bg-[#EFECE6] text-[#78716C]'
                        }`}
                    >
                      {isDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : step}
                    </span>
                    <span
                      className={`text-[10.5px] leading-tight text-center truncate max-w-full ${isCurrent
                        ? 'font-bold text-[#141414]'
                        : isDone
                          ? 'font-semibold text-[#141414]'
                          : 'font-medium text-[#78716C]'
                        }`}
                    >
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="h-1 w-full rounded-full bg-[#EFECE6] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#E63C3A] transition-all duration-300"
                style={{ width: `${(walkInStep / 3) * 100}%` }}
              />
            </div>
          </div>

          {/* STEP 1: ISI DATA PELANGGAN */}
          {walkInStep === 1 && (
            <div className="space-y-3.5">
              <div className="bg-[#FFFFFF] border border-black/10 shadow-[0_6px_18px_rgba(20,20,20,0.05)] rounded-[20px] p-4 space-y-3.5 overflow-hidden">
                <div className="flex items-center justify-between pb-2.5 border-b border-black/8">
                  <span className="text-[13.5px] font-bold text-[#141414] flex items-center gap-1.5">
                    <User className="w-4 h-4 text-[#E63C3A]" />
                    <span>1. Data Pelanggan Walk-in</span>
                  </span>
                  <span className="text-[11px] font-medium text-[#57534E]">Wajib diisi</span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                  <div className="col-span-2 min-w-0">
                    <label className="block text-[11.5px] font-semibold text-[#141414] mb-1">
                      Nama Pelanggan <span className="text-[#E63C3A]">*</span>
                    </label>
                    <input
                      type="text"
                      aria-label="Nama Pelanggan Walk-in Mobile"
                      value={walkInDraft.customerName}
                      onChange={(e) =>
                        setWalkInDraft({ ...walkInDraft, customerName: e.target.value })
                      }
                      placeholder="Nama lengkap..."
                      className="w-full min-w-0 max-w-full h-10 px-3 rounded-[12px] bg-[#F4F1EB] border border-black/8 focus:bg-[#FFFFFF] focus:outline-none focus:border-[#141414] text-[13px] text-[#141414] placeholder-[#78716C]"
                    />
                  </div>
                  <div className="col-span-2 min-w-0">
                    <label className="block text-[11.5px] font-semibold text-[#141414] mb-1">
                      No. WhatsApp / HP <span className="text-[#E63C3A]">*</span>
                    </label>
                    <input
                      type="text"
                      aria-label="Nomor HP Walk-in Mobile"
                      value={walkInDraft.customerPhone}
                      onChange={(e) =>
                        setWalkInDraft({ ...walkInDraft, customerPhone: e.target.value })
                      }
                      placeholder="0812-xxxx-xxxx"
                      className="w-full min-w-0 max-w-full h-10 px-3 rounded-[12px] bg-[#F4F1EB] border border-black/8 focus:bg-[#FFFFFF] focus:outline-none focus:border-[#141414] text-[13px] text-[#141414] placeholder-[#78716C] tabular-nums"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-[11.5px] font-semibold text-[#141414] mb-1">
                      Tanggal Ambil
                    </label>
                    <input
                      type="date"
                      aria-label="Tanggal Ambil Walk-in Mobile"
                      value={walkInDraft.pickupDate}
                      onChange={(e) =>
                        setWalkInDraft({ ...walkInDraft, pickupDate: e.target.value })
                      }
                      className="w-full min-w-0 max-w-full h-10 px-2.5 rounded-[12px] bg-[#F4F1EB] border border-black/8 focus:bg-[#FFFFFF] focus:outline-none focus:border-[#141414] text-[12px] text-[#141414] tabular-nums"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-[11.5px] font-semibold text-[#141414] mb-1">
                      Tanggal Kembali
                    </label>
                    <input
                      type="date"
                      aria-label="Tanggal Kembali Walk-in Mobile"
                      value={walkInDraft.returnDate}
                      onChange={(e) =>
                        setWalkInDraft({ ...walkInDraft, returnDate: e.target.value })
                      }
                      className="w-full min-w-0 max-w-full h-10 px-2.5 rounded-[12px] bg-[#F4F1EB] border border-black/8 focus:bg-[#FFFFFF] focus:outline-none focus:border-[#141414] text-[12px] text-[#141414] tabular-nums"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-[11.5px] font-semibold text-[#141414] mb-1">
                      Asal Kota <span className="text-[#E63C3A]">*</span>
                    </label>
                    <input
                      type="text"
                      aria-label="Asal Kota Walk-in Mobile"
                      value={walkInDraft.customerOrigin || ''}
                      onChange={(e) =>
                        setWalkInDraft({ ...walkInDraft, customerOrigin: e.target.value })
                      }
                      placeholder="Contoh: Sleman"
                      className="w-full min-w-0 max-w-full h-10 px-3 rounded-[12px] bg-[#F4F1EB] border border-black/8 focus:bg-[#FFFFFF] focus:outline-none focus:border-[#141414] text-[13px] text-[#141414] placeholder-[#78716C]"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-[11.5px] font-semibold text-[#141414] mb-1">
                      Pembayaran <span className="text-[#E63C3A]">*</span>
                    </label>
                    <select
                      aria-label="Metode Pembayaran Walk-in Mobile"
                      value={walkInDraft.paymentMethod || ''}
                      onChange={(e) =>
                        setWalkInDraft({
                          ...walkInDraft,
                          paymentMethod: (e.target.value || undefined) as BookingDraft['paymentMethod'],
                        })
                      }
                      className="w-full min-w-0 max-w-full h-10 px-2.5 rounded-[12px] bg-[#F4F1EB] border border-black/8 focus:bg-[#FFFFFF] focus:outline-none focus:border-[#141414] text-[12.5px] text-[#141414]"
                    >
                      <option value="">Pilih...</option>
                      <option value="Tunai">Tunai</option>
                      <option value="Transfer">Transfer</option>
                      <option value="QRIS">QRIS</option>
                    </select>
                  </div>
                  <div className="col-span-2 min-w-0">
                    <label className="block text-[11.5px] font-semibold text-[#141414] mb-1">
                      Jaminan Fisik (opsional)
                    </label>
                    <select
                      aria-label="Jaminan Fisik Walk-in Mobile"
                      value={walkInDraft.guaranteeType || ''}
                      onChange={(e) =>
                        setWalkInDraft({
                          ...walkInDraft,
                          guaranteeType: (e.target.value || undefined) as BookingDraft['guaranteeType'],
                        })
                      }
                      className="w-full min-w-0 max-w-full h-10 px-3 rounded-[12px] bg-[#F4F1EB] border border-black/8 focus:bg-[#FFFFFF] focus:outline-none focus:border-[#141414] text-[12.5px] text-[#141414]"
                    >
                      <option value="">Pilih saat serah terima...</option>
                      <option value="KTP">KTP Asli</option>
                      <option value="SIM">SIM A / C</option>
                      <option value="KTM">KTM</option>
                      <option value="Kartu Pelajar">Kartu Pelajar</option>
                    </select>
                  </div>
                  <div className="col-span-2 min-w-0">
                    <label className="block text-[11.5px] font-semibold text-[#141414] mb-1">
                      Catatan Kasir
                    </label>
                    <input
                      type="text"
                      aria-label="Catatan Kasir Walk-in Mobile"
                      value={walkInDraft.notes || ''}
                      onChange={(e) =>
                        setWalkInDraft({ ...walkInDraft, notes: e.target.value })
                      }
                      placeholder="Opsional..."
                      className="w-full min-w-0 max-w-full h-10 px-3 rounded-[12px] bg-[#F4F1EB] border border-black/8 focus:bg-[#FFFFFF] focus:outline-none focus:border-[#141414] text-[13px] text-[#141414] placeholder-[#78716C]"
                    />
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!walkInDraft.customerName.trim()) {
                    onShowToast?.('error', 'Nama pelanggan wajib diisi.');
                    return;
                  }
                  if (!walkInDraft.customerPhone.trim()) {
                    onShowToast?.('error', 'No. WhatsApp / HP wajib diisi.');
                    return;
                  }
                  if (!walkInDraft.customerOrigin?.trim()) {
                    onShowToast?.('error', 'Asal kota wajib diisi.');
                    return;
                  }
                  if (!walkInDraft.paymentMethod) {
                    onShowToast?.('error', 'Metode pembayaran wajib dipilih.');
                    return;
                  }
                  setWalkInStep(2);
                }}
                className="w-full min-h-[46px] px-5 rounded-full bg-[#141414] hover:bg-[#262626] text-[#FFFFFF] text-[13px] font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-[0_8px_20px_rgba(20,20,20,0.14)]"
              >
                <span>Lanjut Pilih Item</span>
                <ArrowRight className="w-4 h-4 text-[#FF6B68]" />
              </button>
            </div>
          )}

          {/* STEP 2: PILIH ITEM */}
          {walkInStep === 2 && (
            <div className="space-y-3.5">
              {/* Pencarian & Daftar Alat */}
              <div className="bg-[#FFFFFF] border border-black/10 shadow-[0_6px_18px_rgba(20,20,20,0.05)] rounded-[20px] p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-black/8">
                  <span className="text-[13.5px] font-bold text-[#141414] flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-[#E63C3A]" />
                    <span>2. Pilih Peralatan Sewa</span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FCEAE9] text-[#E63C3A] text-[11px] font-bold tabular-nums">
                    {walkInDraft.items.length} dipilih
                  </span>
                </div>

                <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-[#F4F1EB] border border-black/8">
                  <Search className="w-3.5 h-3.5 text-[#57534E] shrink-0" />
                  <input
                    type="text"
                    aria-label="Cari alat gudang mobile"
                    value={pickerQuery}
                    onChange={(e) => setPickerQuery(e.target.value)}
                    placeholder="Cari tenda, carrier, headlamp..."
                    className="w-full bg-transparent text-[12.5px] text-[#141414] placeholder-[#78716C] focus:outline-none"
                  />
                </div>

                <div className="max-h-56 overflow-y-auto space-y-2 pr-0.5">
                  {filteredPickerStocks.map((stock) => {
                    const activeVar =
                      stock.variants && stock.variants.length > 0
                        ? selectedVariants[stock.id] || stock.variants[0]
                        : undefined;
                    return (
                      <div
                        key={stock.id}
                        className="p-2.5 rounded-[14px] bg-[#FAF8F5] border border-black/8 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-semibold text-[#141414] truncate">
                              {stock.name}
                            </div>
                            <div className="text-[11px] text-[#57534E] tabular-nums">
                              {formatRupiah(stock.rentalPricePerDay)}/hari &middot; Ready:{' '}
                              <strong
                                className={
                                  stock.stockReady > 0 ? 'text-[#141414]' : 'text-[#E63C3A]'
                                }
                              >
                                {stock.stockReady} unit
                              </strong>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={stock.stockReady === 0}
                            onClick={() => handleAddEquipment(stock, activeVar)}
                            className="px-3 py-1.5 rounded-full bg-[#141414] hover:bg-[#262626] disabled:opacity-40 text-[#FFFFFF] text-[11px] font-semibold shrink-0 cursor-pointer transition-colors"
                          >
                            {stock.stockReady > 0 ? '+ Pilih' : 'Habis'}
                          </button>
                        </div>
                        {stock.variants && stock.variants.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {stock.variants.map((v) => (
                              <button
                                key={v}
                                type="button"
                                onClick={() =>
                                  setSelectedVariants((prev) => ({
                                    ...prev,
                                    [stock.id]: v,
                                  }))
                                }
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border cursor-pointer transition-colors ${activeVar === v
                                  ? 'bg-[#FCEAE9] text-[#E63C3A] border-[#E63C3A]/40'
                                  : 'bg-[#FFFFFF] text-[#57534E] border-black/8'
                                  }`}
                              >
                                {v}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Keranjang Item Dipilih */}
              <div className="bg-[#FFFFFF] border border-black/10 shadow-[0_6px_18px_rgba(20,20,20,0.05)] rounded-[20px] p-4 space-y-2.5">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-bold text-[#141414]">Item Terpilih ({walkInDraft.items.length})</span>
                  <span className="font-bold text-[#141414] tabular-nums">
                    {formatRupiah(costs.total)} ({rentalDays} hr)
                  </span>
                </div>

                {walkInDraft.items.length === 0 ? (
                  <div className="p-3.5 rounded-[14px] border border-dashed border-black/15 bg-[#FAF8F5] text-center text-[12px] text-[#57534E]">
                    Belum ada alat dipilih. Ketuk <strong className="text-[#141414]">+ Pilih</strong> di atas.
                  </div>
                ) : (
                  <div className="divide-y divide-black/8 border border-black/8 rounded-[14px] bg-[#FAF8F5]">
                    {walkInDraft.items.map((it) => (
                      <div
                        key={it.id}
                        className="px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-[12px] font-semibold text-[#141414] truncate">
                            {it.name}
                          </div>
                          <div className="text-[11px] text-[#57534E] tabular-nums">
                            {formatRupiah(it.pricePerDay)}/hari
                            {it.variant ? ` · ${it.variant}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label={`Kurangi ${it.name}`}
                            onClick={() => handleUpdateQty(it.id, -1)}
                            className="w-7 h-7 rounded-full bg-[#FFFFFF] border border-black/10 flex items-center justify-center text-[#57534E] hover:text-[#141414] cursor-pointer transition-colors"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-5 text-center text-[12px] font-semibold text-[#141414] tabular-nums">
                            {it.qty}
                          </span>
                          <button
                            type="button"
                            aria-label={`Tambah ${it.name}`}
                            onClick={() => handleUpdateQty(it.id, 1)}
                            className="w-7 h-7 rounded-full bg-[#FFFFFF] border border-black/10 flex items-center justify-center text-[#57534E] hover:text-[#141414] cursor-pointer transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${it.name}`}
                            onClick={() => handleRemoveItem(it.id)}
                            className="p-1.5 text-[#78716C] hover:text-[#E63C3A] cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-[auto_1fr] gap-2">
                <button
                  type="button"
                  onClick={() => setWalkInStep(1)}
                  className="min-h-[46px] px-4 rounded-full bg-[#FFFFFF] hover:bg-[#FAF8F5] border border-black/10 text-[#141414] text-[12.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Kembali</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (walkInDraft.items.length === 0) {
                      onShowToast?.('error', 'Pilih minimal 1 peralatan sewa terlebih dahulu.');
                      return;
                    }
                    setWalkInStep(3);
                  }}
                  className="min-h-[46px] px-5 rounded-full bg-[#141414] hover:bg-[#262626] text-[#FFFFFF] text-[13px] font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-[0_8px_20px_rgba(20,20,20,0.14)]"
                >
                  <span>Lanjut Konfirmasi</span>
                  <ArrowRight className="w-4 h-4 text-[#FF6B68]" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: KONFIRMASI */}
          {walkInStep === 3 && (
            <div className="space-y-3.5">
              <div className="bg-[#FFFFFF] border border-black/10 shadow-[0_6px_18px_rgba(20,20,20,0.05)] rounded-[20px] p-4 space-y-3.5">
                <div className="flex items-center justify-between pb-2.5 border-b border-black/8">
                  <span className="text-[13.5px] font-bold text-[#141414] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#E63C3A]" />
                    <span>3. Konfirmasi Pesanan</span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F4F1EB] text-[11px] font-semibold text-[#57534E] tabular-nums">
                    {rentalDays} Hari
                  </span>
                </div>

                {/* Ringkasan Pelanggan */}
                <div className="rounded-[14px] bg-[#FAF8F5] border border-black/8 p-3 space-y-1.5 text-[12px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#57534E] uppercase tracking-wider">
                      Data Pelanggan
                    </span>
                    <button
                      type="button"
                      onClick={() => setWalkInStep(1)}
                      className="text-[11px] font-semibold text-[#E63C3A] hover:underline cursor-pointer"
                    >
                      Ubah
                    </button>
                  </div>
                  <div className="font-bold text-[#141414] text-[13px]">
                    {walkInDraft.customerName}
                  </div>
                  <div className="text-[#57534E] tabular-nums">
                    {walkInDraft.customerPhone} &middot; {walkInDraft.customerOrigin}
                  </div>
                  <div className="text-[#57534E] tabular-nums">
                    {walkInDraft.pickupDate} s/d {walkInDraft.returnDate} ({rentalDays} hari)
                  </div>
                  <div className="text-[#57534E]">
                    Pembayaran: <strong className="text-[#141414]">{walkInDraft.paymentMethod}</strong>
                    {walkInDraft.guaranteeType ? (
                      <>
                        {' '}
                        &middot; Jaminan: <strong className="text-[#141414]">{walkInDraft.guaranteeType}</strong>
                      </>
                    ) : null}
                  </div>
                  {walkInDraft.notes ? (
                    <div className="text-[#57534E] italic">Catatan: {walkInDraft.notes}</div>
                  ) : null}
                </div>

                {/* Ringkasan Peralatan */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="text-[11px] font-semibold text-[#57534E] uppercase tracking-wider">
                      Peralatan Sewa ({walkInDraft.items.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setWalkInStep(2)}
                      className="text-[11px] font-semibold text-[#E63C3A] hover:underline cursor-pointer"
                    >
                      Ubah
                    </button>
                  </div>
                  <div className="divide-y divide-black/8 border border-black/8 rounded-[14px] bg-[#FAF8F5]">
                    {walkInDraft.items.map((it) => (
                      <div
                        key={it.id}
                        className="px-3 py-2 flex items-center justify-between gap-2 text-[12px]"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-[#141414]">
                            {it.qty}x {it.name}
                          </span>
                          {it.variant && (
                            <span className="text-[#57534E] text-[11px]"> ({it.variant})</span>
                          )}
                        </div>
                        <span className="font-semibold text-[#141414] tabular-nums shrink-0">
                          {formatRupiah(it.pricePerDay * it.qty * rentalDays)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Total Sewa */}
                <div className="rounded-[14px] bg-[#FCEAE9]/60 border border-[#E63C3A]/20 px-3.5 py-3 flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-[#141414] tabular-nums">
                    Total Sewa ({rentalDays} Hari)
                  </span>
                  <span className="font-display text-[19px] font-extrabold text-[#141414] tabular-nums">
                    {formatRupiah(costs.total)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleConfirmWalkIn}
                  className="w-full min-h-[46px] px-4 rounded-full bg-[#E63C3A] hover:bg-[#D43331] text-[#FFFFFF] text-[13px] font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors shadow-[0_8px_20px_rgba(230,60,58,0.24)]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#FFFFFF] shrink-0" />
                  <span>Konfirmasi Walk-in</span>
                </button>
                <div className="grid grid-cols-[auto_1fr] gap-2">
                  <button
                    type="button"
                    onClick={() => setWalkInStep(2)}
                    className="min-h-[42px] px-4 rounded-full bg-[#FFFFFF] hover:bg-[#FAF8F5] border border-black/10 text-[#141414] text-[12.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Kembali</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveBooking}
                    className="min-h-[42px] px-4 rounded-full bg-[#141414] hover:bg-[#262626] text-[#FFFFFF] text-[13px] font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <span>Simpan Booking</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#FF6B68] shrink-0" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
