import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  MessageSquarePlus,
  Trash2,
  Maximize2,
  X,
  SendHorizontal,
  Loader2,
  Plus,
  Minus,
  PenLine,
  User,
  Package,
  ArrowRight,
  Search,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
} from 'lucide-react';
import type { DetailedStockItem } from '../../utils/systemDiagramLogic';
import type { BookingDraft } from '../../utils/dashboardLogic';
import { formatRupiah } from '../../utils/rentalAuth';

interface SampleChatOption {
  label: string;
  text: string;
}

interface QuickOrderWidgetProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  onExpandToFull: () => void;
  activeTab: 'ai-extract' | 'manual-walkin';
  onChangeTab: (tab: 'ai-extract' | 'manual-walkin') => void;
  sampleChats: SampleChatOption[];
  rawChatInput: string;
  onChangeRawChatInput: (value: string) => void;
  hasAiExtracted: boolean;
  isAiProcessing: boolean;
  onRunAiExtract: () => void;
  onResetDraft: () => void;
  bookingDraft: BookingDraft;
  onChangeBookingDraft: (draft: BookingDraft) => void;
  manualDraft: BookingDraft;
  onChangeManualDraft: (draft: BookingDraft) => void;
  rentalDays: number;
  costs: {
    subtotal: number;
    discount: number;
    total: number;
  };
  detailedStocks: DetailedStockItem[];
  onUpdateItemQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onAddItem: (stockItem: DetailedStockItem, variant?: string) => void;
  onSaveBookingDraft: () => void;
  onConfirmDirectWalkIn: () => void;
  onShowToast: (type: 'success' | 'error' | 'loading', message: string) => void;
}

export const QuickOrderWidget: React.FC<QuickOrderWidgetProps> = ({
  isOpen,
  onToggleOpen,
  onClose,
  onExpandToFull,
  activeTab,
  onChangeTab,
  sampleChats,
  rawChatInput,
  onChangeRawChatInput,
  hasAiExtracted,
  isAiProcessing,
  onRunAiExtract,
  onResetDraft,
  bookingDraft,
  onChangeBookingDraft,
  manualDraft,
  onChangeManualDraft,
  rentalDays,
  costs,
  detailedStocks,
  onUpdateItemQty,
  onRemoveItem,
  onAddItem,
  onSaveBookingDraft,
  onConfirmDirectWalkIn,
  onShowToast,
}) => {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const extractedCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && activeTab === 'ai-extract' && hasAiExtracted) {
      extractedCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [isOpen, activeTab, hasAiExtracted, bookingDraft]);

  const filteredPickerStocks = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return detailedStocks;
    return detailedStocks.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q)
    );
  }, [detailedStocks, pickerQuery]);

  const currentItems = activeTab === 'ai-extract' ? bookingDraft.items : manualDraft.items;
  const activeDraftBadgeCount =
    activeTab === 'ai-extract'
      ? hasAiExtracted
        ? bookingDraft.items.length
        : 0
      : manualDraft.items.length;

  return (
    <div className="hidden md:block fixed bottom-5 right-5 z-40">
      {/* POPUP WIDGET 2-TAB (Apple HIG Sabana Obsidian & Alpine System) */}
      {isOpen && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="Widget Tambah Pesanan"
          className="mb-3 w-[400px] max-w-[calc(100vw-2.5rem)] h-[min(600px,calc(100vh-112px))] glass-modal rounded-[16px] flex flex-col overflow-hidden transition-colors duration-200"
        >
          {/* Header Deep Forest + Tab Switcher */}
          <div className="bg-[#0F1F17] dark:bg-[#1E3A2E] text-[#F5F6F2] shrink-0 border-b border-[var(--sabana-border)] rounded-t-[16px]">
            <div className="px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-white/12 border border-[#C7CBB8]/20 flex items-center justify-center shrink-0">
                  <MessageSquarePlus className="w-4.5 h-4.5 text-[#F5F6F2]" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-[15px] font-semibold text-[#F5F6F2] leading-tight truncate">
                    Tambah Pesanan
                  </h2>
                  <p className="text-[11px] text-[#C7CBB8] leading-tight truncate mt-0.5">
                    Input WA AI &amp; Kasir Walk-in
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={onResetDraft}
                  aria-label="Reset draf tab aktif"
                  title="Kosongkan draf tab aktif"
                  className="w-8 h-8 rounded-full hover:bg-white/12 text-[#C7CBB8] hover:text-[#F5F6F2] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onExpandToFull}
                  aria-label="Buka tampilan penuh Tambah Pesanan"
                  title="Buka tampilan layar penuh"
                  className="w-8 h-8 rounded-full hover:bg-white/12 text-[#C7CBB8] hover:text-[#F5F6F2] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup widget Tambah Pesanan"
                  title="Tutup"
                  className="w-8 h-8 rounded-full hover:bg-white/12 text-[#C7CBB8] hover:text-[#F5F6F2] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 2-Tab Segmented Control ala Apple di dalam Header */}
            <div className="px-4 pb-3">
              <div
                role="tablist"
                aria-label="Metode Tambah Pesanan"
                className="grid grid-cols-2 gap-1 p-1 rounded-[8px] bg-black/25"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'ai-extract'}
                  onClick={() => {
                    onChangeTab('ai-extract');
                    setIsPickerOpen(false);
                  }}
                  className={`py-1.5 px-2.5 rounded-[6px] text-[12px] font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    activeTab === 'ai-extract'
                      ? 'bg-[#F5F6F2] text-[#0F1F17] dark:bg-[#080D0A] dark:text-[#F5F6F2]'
                      : 'text-[#C7CBB8] hover:text-[#F5F6F2]'
                  }`}
                >
                  <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
                  <span>Ekstraksi WA AI</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'manual-walkin'}
                  onClick={() => onChangeTab('manual-walkin')}
                  className={`py-1.5 px-2.5 rounded-[6px] text-[12px] font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    activeTab === 'manual-walkin'
                      ? 'bg-[#F5F6F2] text-[#0F1F17] dark:bg-[#080D0A] dark:text-[#F5F6F2]'
                      : 'text-[#C7CBB8] hover:text-[#F5F6F2]'
                  }`}
                >
                  <PenLine className="w-3.5 h-3.5 shrink-0" />
                  <span>Kasir Walk-in</span>
                  {manualDraft.items.length > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums leading-none ${
                        activeTab === 'manual-walkin'
                          ? 'bg-[#1E3A2E] text-[#F5F6F2] dark:bg-[#3E5A3F] dark:text-[#F5F6F2]'
                          : 'bg-[#F5F6F2]/20 text-[#F5F6F2]'
                      }`}
                    >
                      {manualDraft.items.length}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* =============================================================== */}
          {/* TAB 1 BODY + FOOTER: EKSTRAKSI WA AI                            */}
          {/* =============================================================== */}
          {activeTab === 'ai-extract' && (
            <>
              <div className="flex-1 sabana-glass-bg overflow-y-auto p-3.5 space-y-3">
                <div className="text-center text-[11px] font-medium text-[var(--sabana-muted)]">Hari ini</div>

                {/* Bubble Sambutan Panduan */}
                {!hasAiExtracted && (
                  <div className="glass-card rounded-[16px] p-3.5 text-[12px] text-[var(--sabana-ink)] leading-[1.5]">
                    Tempel pesan WhatsApp pelanggan di kotak bawah atau pilih contoh chat untuk mengekstrak draf pesanan.
                  </div>
                )}

                {/* Bubble Pratinjau Input Chat & Hasil Ekstraksi */}
                {hasAiExtracted && (
                  <div className="space-y-3">
                    {rawChatInput.trim() && (
                      <div className="ml-auto max-w-[90%] glass-emerald-tint text-[var(--sabana-ink)] rounded-[16px] px-3.5 py-2.5 text-[11px] leading-[1.45] whitespace-pre-line">
                        {rawChatInput.trim().length > 140
                          ? `${rawChatInput.trim().slice(0, 140)}...`
                          : rawChatInput.trim()}
                      </div>
                    )}

                    {/* Kartu Draf Hasil Ekstraksi (Editable) */}
                    <div
                      ref={extractedCardRef}
                      className="glass-card rounded-[16px] p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-[var(--sabana-border)]">
                        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--sabana-growth)]" />
                          <span>Hasil Ekstraksi Pesanan</span>
                        </div>
                        <span className="text-[11px] text-[var(--sabana-muted)] tabular-nums">
                          {rentalDays} Hari
                        </span>
                      </div>

                      {/* Data Pelanggan Ringkas */}
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <label className="block text-[10px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                            Nama Pelanggan
                          </label>
                          <input
                            type="text"
                            aria-label="Nama Pelanggan WA"
                            value={bookingDraft.customerName}
                            onChange={(e) =>
                              onChangeBookingDraft({
                                ...bookingDraft,
                                customerName: e.target.value,
                              })
                            }
                            className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px] font-medium"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                            No. WhatsApp
                          </label>
                          <input
                            type="text"
                            aria-label="Nomor WhatsApp Pelanggan"
                            value={bookingDraft.customerPhone}
                            onChange={(e) =>
                              onChangeBookingDraft({
                                ...bookingDraft,
                                customerPhone: e.target.value,
                              })
                            }
                            className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px] tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                            Tanggal Ambil
                          </label>
                          <input
                            type="date"
                            aria-label="Tanggal Ambil WA"
                            value={bookingDraft.pickupDate}
                            onChange={(e) =>
                              onChangeBookingDraft({
                                ...bookingDraft,
                                pickupDate: e.target.value,
                              })
                            }
                            className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[11px] tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                            Tanggal Kembali
                          </label>
                          <input
                            type="date"
                            aria-label="Tanggal Kembali WA"
                            value={bookingDraft.returnDate}
                            onChange={(e) =>
                              onChangeBookingDraft({
                                ...bookingDraft,
                                returnDate: e.target.value,
                              })
                            }
                            className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[11px] tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                            Asal Kota <span className="text-[var(--sabana-crimson)]">*</span>
                          </label>
                          <input
                            type="text"
                            aria-label="Asal Kota WA"
                            value={bookingDraft.customerOrigin || ''}
                            onChange={(e) =>
                              onChangeBookingDraft({
                                ...bookingDraft,
                                customerOrigin: e.target.value,
                              })
                            }
                            placeholder="Contoh: Sleman"
                            className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                            Pembayaran <span className="text-[var(--sabana-crimson)]">*</span>
                          </label>
                          <select
                            aria-label="Metode Pembayaran WA"
                            value={bookingDraft.paymentMethod || ''}
                            onChange={(e) =>
                              onChangeBookingDraft({
                                ...bookingDraft,
                                paymentMethod: (e.target.value || undefined) as BookingDraft['paymentMethod'],
                              })
                            }
                            className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[11px]"
                          >
                            <option value="" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Pilih...</option>
                            <option value="Tunai" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Tunai</option>
                            <option value="Transfer" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Transfer</option>
                            <option value="QRIS" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">QRIS</option>
                          </select>
                        </div>
                      </div>

                      {/* Daftar Alat Terdeteksi */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-[var(--sabana-ink)]">
                            Alat Disewa ({bookingDraft.items.length})
                          </span>
                          <button
                            type="button"
                            onClick={() => setIsPickerOpen((prev) => !prev)}
                            className="text-[11px] font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8] hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>{isPickerOpen ? 'Tutup Daftar' : 'Tambah Alat'}</span>
                          </button>
                        </div>

                        {isPickerOpen && (
                          <div className="p-2 rounded-[8px] border border-[var(--sabana-border-strong)] bg-[var(--sabana-surface-elevated)] space-y-1.5 max-h-40 overflow-y-auto">
                            {detailedStocks.map((stock) => {
                              const activeVar =
                                stock.variants && stock.variants.length > 0
                                  ? selectedVariants[stock.id] || stock.variants[0]
                                  : undefined;
                              return (
                                <div
                                  key={stock.id}
                                  className="p-2 rounded-[7px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] space-y-1.5"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="text-[11px] font-semibold text-[var(--sabana-ink)] truncate">
                                        {stock.name}
                                      </div>
                                      <div className="text-[10px] text-[var(--sabana-muted)] tabular-nums">
                                        {formatRupiah(stock.rentalPricePerDay)}/hr &middot; Ready{' '}
                                        {stock.stockReady}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      disabled={stock.stockReady === 0}
                                      onClick={() => onAddItem(stock, activeVar)}
                                      className="px-2 py-1 rounded-[6px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] disabled:bg-[var(--sabana-control-muted)] disabled:text-[var(--sabana-muted)] text-[var(--sabana-on-primary)] text-[10px] font-semibold shrink-0 cursor-pointer transition-colors"
                                    >
                                      + Tambah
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
                                          className={`px-1.5 py-0.5 rounded-[5px] text-[9px] font-semibold border cursor-pointer transition-colors ${
                                            activeVar === v
                                              ? 'glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8] border-[var(--sabana-primary-hover)]'
                                              : 'bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink-secondary)] border-[var(--sabana-border)]'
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

                        {bookingDraft.items.length === 0 ? (
                          <div className="p-2.5 rounded-[8px] border border-dashed border-[var(--sabana-border)] bg-[var(--sabana-surface-muted)] text-[11px] text-[var(--sabana-muted)] text-center">
                            Belum ada item alat. Klik "+ Tambah Alat".
                          </div>
                        ) : (
                          <div className="divide-y divide-[var(--sabana-border)] border border-[var(--sabana-border)] rounded-[8px] bg-[var(--sabana-surface-muted)]">
                            {bookingDraft.items.map((it) => (
                              <div
                                key={it.id}
                                className="px-2.5 py-2 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <div className="text-[11px] font-semibold text-[var(--sabana-ink)] truncate">
                                    {it.name}
                                  </div>
                                  <div className="text-[10px] text-[var(--sabana-muted)] tabular-nums">
                                    {formatRupiah(it.pricePerDay)}/hari
                                    {it.variant ? ` · ${it.variant}` : ''}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    aria-label={`Kurangi ${it.name}`}
                                    onClick={() => onUpdateItemQty(it.id, -1)}
                                    className="w-5 h-5 rounded-[5px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] hover:bg-[var(--sabana-surface-accent)] flex items-center justify-center text-[var(--sabana-ink-secondary)] cursor-pointer transition-colors"
                                  >
                                    <Minus className="w-2.5 h-2.5" />
                                  </button>
                                  <span className="w-5 text-center text-[11px] font-semibold text-[var(--sabana-ink)] tabular-nums">
                                    {it.qty}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`Tambah ${it.name}`}
                                    onClick={() => onUpdateItemQty(it.id, 1)}
                                    className="w-5 h-5 rounded-[5px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] hover:bg-[var(--sabana-surface-accent)] flex items-center justify-center text-[var(--sabana-ink-secondary)] cursor-pointer transition-colors"
                                  >
                                    <Plus className="w-2.5 h-2.5" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Hapus ${it.name}`}
                                    onClick={() => onRemoveItem(it.id)}
                                    className="p-1 text-[var(--sabana-muted)] hover:text-[var(--sabana-crimson)] cursor-pointer transition-colors"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Ringkasan Biaya & Tombol Aksi */}
                      <div className="px-3.5 py-2.5 rounded-[12px] glass-emerald-tint flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[var(--sabana-ink-secondary)]">
                          Total ({rentalDays} Hari)
                        </span>
                        <span className="font-display text-[14px] font-semibold text-[var(--sabana-ink)] tabular-nums">
                          {formatRupiah(costs.total)}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={onSaveBookingDraft}
                          className="min-h-[38px] px-3 rounded-[8px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] border border-transparent text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        >
                          <span>Simpan Booking</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={onConfirmDirectWalkIn}
                          className="min-h-[38px] px-3 rounded-[8px] glass-card hover:bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink)] text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--sabana-growth)]" />
                          <span>Langsung Diambil</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Chat: Quick Sample Chips + Input Bar */}
              <div className="glass-chrome border-t border-[var(--sabana-border)] p-3 space-y-2 shrink-0">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {sampleChats.map((sample, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        onChangeRawChatInput(sample.text);
                        onShowToast('success', `Contoh chat "${sample.label}" dimuat.`);
                      }}
                      className="px-3 py-1 rounded-[8px] glass-card hover:bg-[var(--sabana-surface-accent)] text-[11px] font-medium text-[var(--sabana-ink-secondary)] hover:text-[var(--sabana-ink)] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-end gap-2 glass-input focus-within:border-[var(--sabana-primary-hover)] rounded-[10px] px-3 py-1.5 transition-colors">
                  <textarea
                    rows={2}
                    aria-label="Tempel percakapan WhatsApp pelanggan"
                    value={rawChatInput}
                    onChange={(e) => onChangeRawChatInput(e.target.value)}
                    placeholder="Tempel chat WhatsApp pelanggan..."
                    className="flex-1 bg-transparent text-[12px] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] resize-none focus:outline-none leading-[1.4] py-0.5"
                  />
                  <button
                    type="button"
                    disabled={isAiProcessing}
                    onClick={onRunAiExtract}
                    aria-label="Ekstrak chat WhatsApp"
                    title="Ekstrak Chat WhatsApp"
                    className="w-9 h-9 rounded-[8px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] disabled:opacity-50 text-[var(--sabana-on-primary)] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    {isAiProcessing ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[var(--sabana-on-primary)]" />
                    ) : (
                      <SendHorizontal className="w-4 h-4 text-[var(--sabana-on-primary)]" />
                    )}
                  </button>
                </div>
              </div>
            </>
          )}

          {/* =============================================================== */}
          {/* TAB 2 BODY + FOOTER: KASIR WALK-IN                              */}
          {/* =============================================================== */}
          {activeTab === 'manual-walkin' && (
            <>
              <div className="flex-1 sabana-glass-bg overflow-y-auto p-3.5 space-y-3">
                {/* Form Data Penyewa Walk-in */}
                <div className="glass-card rounded-[16px] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[var(--sabana-border)]">
                    <span className="text-[12px] font-semibold text-[var(--sabana-ink)] flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-[var(--sabana-growth)]" />
                      <span>Data Pelanggan Walk-in</span>
                    </span>
                    <span className="text-[10px] text-[var(--sabana-muted)]">Wajib diisi</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <label className="block text-[10px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                        Nama Pelanggan <span className="text-[var(--sabana-crimson)]">*</span>
                      </label>
                      <input
                        type="text"
                        aria-label="Nama Pelanggan Walk-in"
                        value={manualDraft.customerName}
                        onChange={(e) =>
                          onChangeManualDraft({
                            ...manualDraft,
                            customerName: e.target.value,
                          })
                        }
                        placeholder="Nama penyewa..."
                        className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                        No. WhatsApp / HP <span className="text-[var(--sabana-crimson)]">*</span>
                      </label>
                      <input
                        type="text"
                        aria-label="Nomor HP Walk-in"
                        value={manualDraft.customerPhone}
                        onChange={(e) =>
                          onChangeManualDraft({
                            ...manualDraft,
                            customerPhone: e.target.value,
                          })
                        }
                        placeholder="0812-xxxx-xxxx"
                        className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                        Tanggal Ambil
                      </label>
                      <input
                        type="date"
                        aria-label="Tanggal Ambil Walk-in"
                        value={manualDraft.pickupDate}
                        onChange={(e) =>
                          onChangeManualDraft({
                            ...manualDraft,
                            pickupDate: e.target.value,
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[11px] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                        Tanggal Kembali
                      </label>
                      <input
                        type="date"
                        aria-label="Tanggal Kembali Walk-in"
                        value={manualDraft.returnDate}
                        onChange={(e) =>
                          onChangeManualDraft({
                            ...manualDraft,
                            returnDate: e.target.value,
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[11px] tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <label className="block text-[10px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                        Asal Kota <span className="text-[var(--sabana-crimson)]">*</span>
                      </label>
                      <input
                        type="text"
                        aria-label="Asal Kota Walk-in"
                        value={manualDraft.customerOrigin || ''}
                        onChange={(e) =>
                          onChangeManualDraft({
                            ...manualDraft,
                            customerOrigin: e.target.value,
                          })
                        }
                        placeholder="Contoh: Sleman"
                        className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                        Pembayaran <span className="text-[var(--sabana-crimson)]">*</span>
                      </label>
                      <select
                        aria-label="Metode Pembayaran Walk-in"
                        value={manualDraft.paymentMethod || ''}
                        onChange={(e) =>
                          onChangeManualDraft({
                            ...manualDraft,
                            paymentMethod: (e.target.value || undefined) as BookingDraft['paymentMethod'],
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[11px]"
                      >
                        <option value="" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Pilih...</option>
                        <option value="Tunai" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Tunai</option>
                        <option value="Transfer" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Transfer</option>
                        <option value="QRIS" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">QRIS</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                        Jaminan Fisik (opsional)
                      </label>
                      <select
                        aria-label="Jaminan Fisik Walk-in"
                        value={manualDraft.guaranteeType || ''}
                        onChange={(e) =>
                          onChangeManualDraft({
                            ...manualDraft,
                            guaranteeType: (e.target.value || undefined) as BookingDraft['guaranteeType'],
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[11px]"
                      >
                        <option value="" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Pilih saat serah terima...</option>
                        <option value="KTP" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">KTP Asli</option>
                        <option value="SIM" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">SIM A / C</option>
                        <option value="KTM" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">KTM</option>
                        <option value="Kartu Pelajar" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Kartu Pelajar</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                        Catatan Kasir
                      </label>
                      <input
                        type="text"
                        aria-label="Catatan Kasir Walk-in"
                        value={manualDraft.notes || ''}
                        onChange={(e) =>
                          onChangeManualDraft({
                            ...manualDraft,
                            notes: e.target.value,
                          })
                        }
                        placeholder="Opsional..."
                        className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[11px]"
                      />
                    </div>
                  </div>
                </div>

                {/* Daftar & Pemilih Alat Inline */}
                <div className="glass-card rounded-[16px] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-[var(--sabana-ink)] flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-[var(--sabana-growth)]" />
                      <span>Peralatan Sewa ({currentItems.length})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsPickerOpen((prev) => !prev)}
                      className="px-3 py-1 rounded-[6px] glass-emerald-tint hover:bg-[var(--sabana-surface-accent)] text-[var(--sabana-growth)] dark:text-[#C7CBB8] text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Pilih Alat</span>
                      {isPickerOpen ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </button>
                  </div>

                  {/* Pemilih Alat Inline (tanpa modal bertumpuk) */}
                  {isPickerOpen && (
                    <div className="p-2.5 rounded-[9px] bg-[var(--sabana-surface-elevated)] border border-[var(--sabana-border-strong)] space-y-2">
                      <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[7px] glass-input">
                        <Search className="w-3.5 h-3.5 text-[var(--sabana-muted)] shrink-0" />
                        <input
                          type="text"
                          aria-label="Cari alat gudang"
                          value={pickerQuery}
                          onChange={(e) => setPickerQuery(e.target.value)}
                          placeholder="Cari tenda, carrier, headlamp..."
                          className="w-full bg-transparent text-[11px] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] focus:outline-none"
                        />
                      </div>

                      <div className="max-h-44 overflow-y-auto space-y-1.5 pr-0.5">
                        {filteredPickerStocks.length === 0 ? (
                          <div className="text-[11px] text-[var(--sabana-muted)] text-center py-3">
                            Alat tidak ditemukan.
                          </div>
                        ) : (
                          filteredPickerStocks.map((stock) => {
                            const activeVar =
                              stock.variants && stock.variants.length > 0
                                ? selectedVariants[stock.id] || stock.variants[0]
                                : undefined;
                            return (
                              <div
                                key={stock.id}
                                className="p-2 rounded-[7px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-semibold text-[var(--sabana-ink)] truncate">
                                      {stock.name}
                                    </div>
                                    <div className="text-[10px] text-[var(--sabana-muted)] tabular-nums">
                                      {formatRupiah(stock.rentalPricePerDay)}/hari &middot; Ready:{' '}
                                      <strong
                                        className={
                                          stock.stockReady > 0 ? 'text-[var(--sabana-growth)]' : 'text-[var(--sabana-crimson)]'
                                        }
                                      >
                                        {stock.stockReady} unit
                                      </strong>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={stock.stockReady === 0}
                                    onClick={() => onAddItem(stock, activeVar)}
                                    className="px-2.5 py-1 rounded-[6px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] disabled:bg-[var(--sabana-control-muted)] disabled:text-[var(--sabana-muted)] text-[var(--sabana-on-primary)] text-[10px] font-semibold shrink-0 cursor-pointer transition-colors"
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
                                        className={`px-1.5 py-0.5 rounded-[5px] text-[9px] font-semibold border cursor-pointer transition-colors ${
                                          activeVar === v
                                            ? 'glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8] border-[var(--sabana-primary-hover)]'
                                            : 'bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink-secondary)] border-[var(--sabana-border)]'
                                        }`}
                                      >
                                        {v}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}

                  {/* Daftar Item Dipilih */}
                  {manualDraft.items.length === 0 ? (
                    <div className="p-4 rounded-[8px] border border-dashed border-[var(--sabana-border)] bg-[var(--sabana-surface-muted)] text-center text-[11px] text-[var(--sabana-muted)]">
                      Belum ada peralatan dipilih. Klik <strong className="text-[var(--sabana-ink-secondary)]">"+ Pilih Alat"</strong> di atas.
                    </div>
                  ) : (
                    <div className="divide-y divide-[var(--sabana-border)] border border-[var(--sabana-border)] rounded-[8px] bg-[var(--sabana-surface-muted)]">
                      {manualDraft.items.map((it) => (
                        <div
                          key={it.id}
                          className="px-2.5 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold text-[var(--sabana-ink)] truncate">
                              {it.name}
                            </div>
                            <div className="text-[10px] text-[var(--sabana-muted)] tabular-nums">
                              {formatRupiah(it.pricePerDay)}/hari
                              {it.variant ? ` · ${it.variant}` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-label={`Kurangi ${it.name}`}
                              onClick={() => onUpdateItemQty(it.id, -1)}
                              className="w-5 h-5 rounded-[5px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] hover:bg-[var(--sabana-surface-accent)] flex items-center justify-center text-[var(--sabana-ink-secondary)] cursor-pointer transition-colors"
                            >
                              <Minus className="w-2.5 h-2.5" />
                            </button>
                            <span className="w-5 text-center text-[11px] font-semibold text-[var(--sabana-ink)] tabular-nums">
                              {it.qty}
                            </span>
                            <button
                              type="button"
                              aria-label={`Tambah ${it.name}`}
                              onClick={() => onUpdateItemQty(it.id, 1)}
                              className="w-5 h-5 rounded-[5px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] hover:bg-[var(--sabana-surface-accent)] flex items-center justify-center text-[var(--sabana-ink-secondary)] cursor-pointer transition-colors"
                            >
                              <Plus className="w-2.5 h-2.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Hapus ${it.name}`}
                              onClick={() => onRemoveItem(it.id)}
                              className="p-1 text-[var(--sabana-muted)] hover:text-[var(--sabana-crimson)] cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Footer Walk-in: Total & CTA Konfirmasi */}
              <div className="glass-chrome border-t border-[var(--sabana-border)] p-3.5 space-y-2.5 shrink-0">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[var(--sabana-ink-secondary)] font-medium tabular-nums">
                    Total Sewa ({rentalDays} Hari)
                  </span>
                  <span className="font-display text-[16px] font-semibold text-[var(--sabana-ink)] tabular-nums">
                    {formatRupiah(costs.total)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onConfirmDirectWalkIn}
                    className="min-h-[40px] px-3 rounded-[8px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] border border-transparent text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--sabana-on-primary)]" />
                    <span>Konfirmasi Walk-in</span>
                  </button>
                  <button
                    type="button"
                    onClick={onSaveBookingDraft}
                    className="min-h-[40px] px-3 rounded-[8px] glass-card hover:bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink)] text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    <span>Simpan Booking</span>
                    <ArrowRight className="w-3 h-3 text-[var(--sabana-muted)]" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* TOMBOL FLOATING POJOK KANAN BAWAH (FAB) */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Tutup widget Tambah Pesanan' : 'Tambah Pesanan'}
          title="Tambah Pesanan"
          className="w-14 h-14 rounded-[14px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] border border-[var(--sabana-border-strong)] text-[var(--sabana-on-primary)] shadow-[0_12px_32px_rgba(0,0,0,0.35)] flex items-center justify-center transition-all duration-150 active:scale-95 cursor-pointer relative"
        >
          {isOpen ? (
            <X className="w-6 h-6 text-[var(--sabana-on-primary)]" />
          ) : (
            <MessageSquarePlus className="w-6 h-6 text-[var(--sabana-on-primary)]" />
          )}
          {!isOpen && activeDraftBadgeCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[var(--sabana-amber)] text-[#080D0A] text-[10px] font-bold flex items-center justify-center tabular-nums border-2 border-[var(--sabana-bg)]">
              {activeDraftBadgeCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
