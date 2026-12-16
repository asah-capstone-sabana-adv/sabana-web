import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Backpack,
  Calendar,
  Check,
  Copy,
  MessageSquarePlus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { ASSISTANT_MAX_CHARS, assistantApi } from '../../api/assistant';
import { isMockAssistant } from '../../api/env';
import type {
  AssistantFeedbackVerdict,
  AssistantMessage,
  AssistantOption,
} from '../../types/assistant';
import type { DetailedStockItem } from '../../types/inventory';
import type { OrderRecord } from '../../types/order';
import { APPLE_SPRING_DEFAULT, triggerHaptic } from '../../utils/appleMotion';
import { useHorizontalSwipe } from '../../utils/swipeNavigation';
import {
  clearAssistantHistory,
  loadAssistantHistory,
  saveAssistantHistory,
} from '../../utils/assistantHistory';
import { readSession } from '../../utils/authSession';
import { AssistantDataCard } from './AssistantDataCard';
import { SabanaAiOrb } from './SabanaAiOrb';

interface StaffAssistantPanelProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'mobile-sheet' | 'desktop-drawer';
  stocks: DetailedStockItem[];
  orders: OrderRecord[];
  staffName?: string;
  isDark?: boolean;
  onNavigateTab?: (target: 'pesanan' | 'stok' | 'rekap') => void;
  onOpenQuickOrder?: (rawChat?: string) => void;
}

const BENTO_ACTIONS = [
  {
    title: 'Cek Stok Carrier',
    desc: 'Carrier 60L & hammock siap sewa',
    query: 'Stok carrier 60L dan hammock hari ini berapa?',
    icon: Backpack,
    tone: 'emerald' as const,
  },
  {
    title: 'Rekap & Telat',
    desc: 'Jadwal ambil, kembali & pesanan telat',
    query: 'Rekap jadwal ambil & telat hari ini',
    icon: Calendar,
    tone: 'coral' as const,
  },
];

const QUICK_PROMPTS: Array<{ label: string; query: string }> = [
  { label: 'Briefing pagi', query: 'Briefing pagi' },
  { label: 'Tarif carrier 60L & hammock', query: 'Harga sewa carrier 60L dan hammock berapa?' },
  { label: 'Pesanan diambil & jaminan', query: 'Cari pesanan status diambil & jaminannya' },
  { label: 'Stok tenda 2 orang & matras', query: 'Stok tenda 2 orang dan matras berapa?' },
  { label: 'Rekap ambil & telat hari ini', query: 'Rekap jadwal ambil & telat hari ini' },
];

function formatMessageTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export const StaffAssistantPanel: React.FC<StaffAssistantPanelProps> = ({
  isOpen,
  onClose,
  mode,
  stocks,
  orders,
  staffName,
  isDark = false,
  onNavigateTab,
  onOpenQuickOrder,
}) => {
  const prefersReduced = useReducedMotion();
  const historyScope = readSession()?.user.username || staffName || 'default';
  const [messages, setMessages] = useState<AssistantMessage[]>(() =>
    loadAssistantHistory(historyScope)
  );
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showQuickDrawer, setShowQuickDrawer] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    saveAssistantHistory(messages, historyScope);
  }, [messages, historyScope]);

  useEffect(() => {
    // Jangan scroll saat sheet baru dibuka (belum ada pesan) agar tidak berebut frame dengan animasi masuk.
    if (!isOpen || (messages.length === 0 && !isSending)) return;
    const timer = window.setTimeout(() => {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isOpen, messages.length, isSending]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showQuickDrawer) setShowQuickDrawer(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, showQuickDrawer, onClose]);

  if (!isOpen) return null;

  const submitQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    triggerHaptic(8);
    setShowQuickDrawer(false);
    const nowIso = new Date().toISOString();
    const staffMsg: AssistantMessage = {
      id: `staff-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'staff',
      text: trimmed,
      timestamp: nowIso,
    };

    setMessages((prev) => [...prev, staffMsg]);
    setInputValue('');
    setIsSending(true);

    try {
      const response = await assistantApi.ask(trimmed, {
        stocks,
        orders,
      });

      const assistantMsg: AssistantMessage = {
        id: response.meta.request_id || `asst-${Date.now()}`,
        role: 'assistant',
        text: response.answer,
        timestamp: new Date().toISOString(),
        response,
        redirectToQuickOrder: response.meta?.args?.redirect === 'quick-order',
        originalQuery: trimmed,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } finally {
      setIsSending(false);
    }
  };

  const handleFeedback = async (msg: AssistantMessage, verdict: AssistantFeedbackVerdict) => {
    if (!msg.response?.meta.request_id || msg.feedback === verdict) return;
    triggerHaptic(8);

    setMessages((prev) =>
      prev.map((item) => (item.id === msg.id ? { ...item, feedback: verdict } : item))
    );

    await assistantApi.sendFeedback({
      request_id: msg.response.meta.request_id,
      verdict,
      selected_option: null,
    });
  };

  const handleCopyAnswer = async (msg: AssistantMessage) => {
    try {
      await navigator.clipboard?.writeText(msg.text);
      triggerHaptic(8);
      setCopiedId(msg.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === msg.id ? null : prev));
      }, 1600);
    } catch {
      // Ignore clipboard restrictions
    }
  };

  const handleOptionSelect = (option: AssistantOption) => {
    void submitQuestion(option.query);
  };

  const handleNavigateTarget = (target: 'pesanan' | 'stok' | 'rekap') => {
    onClose();
    onNavigateTab?.(target);
  };

  const charCount = inputValue.length;
  const isOverLimit = charCount > ASSISTANT_MAX_CHARS;
  const displayName = staffName?.trim() || 'Pegawai';

  const assistantSwipeHandlers = useHorizontalSwipe({
    onSwipePrev: () => {
      if (showQuickDrawer) {
        setShowQuickDrawer(false);
      } else {
        onClose();
      }
    },
    enabled: isOpen,
  });

  const cardSurface = isDark
    ? 'sabana-ambient-card border-white/10 text-[#F5F4F1] shadow-[0_10px_28px_rgba(0,0,0,0.34)]'
    : 'sabana-ambient-card border-black/[0.06] text-[#141414] shadow-[0_4px_16px_rgba(20,20,20,0.05)]';

  const mutedText = isDark ? 'text-[#8E9893]' : 'text-[#575550]';

  const circleBtnClass = isDark
    ? 'bg-[#141917] border-white/12 text-[#F5F4F1] hover:bg-[#1C2320]'
    : 'bg-[#FFFFFF] border-black/[0.07] text-[#141414] hover:bg-[#FAF9F7] shadow-2xs';

  const bodyContent = (
    <div
      {...assistantSwipeHandlers}
      className={`flex flex-col h-full w-full ${isDark ? 'sabana-ai-canvas-dark text-[#F5F4F1]' : 'sabana-ai-canvas text-[#141414]'}`}
    >
      {/* Top Minimalist Floating Nav */}
      <header
        className={`shrink-0 px-4 flex items-center justify-between gap-2 ${
          mode === 'mobile-sheet'
            ? 'pt-[max(0.65rem,env(safe-area-inset-top))] pb-2'
            : 'py-3.5'
        }`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Asisten AI"
          className={`apple-pressable w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${circleBtnClass}`}
        >
          {mode === 'mobile-sheet' ? <ArrowLeft className="w-4 h-4" /> : <X className="w-4 h-4" />}
        </button>

        {messages.length > 0 ? (
          <div className="flex items-center gap-2">
            <SabanaAiOrb size="xs" />
            <span className="font-editorial text-[17px] font-medium tracking-[-0.01em]">
              Asisten Sabana
            </span>
          </div>
        ) : (
          <div aria-hidden="true" />
        )}

        <div className="w-9 h-9 flex items-center justify-end">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic(8);
                setMessages([]);
                clearAssistantHistory();
              }}
              aria-label="Bersihkan riwayat percakapan asisten"
              title="Mulai obrolan baru"
              className={`apple-pressable w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${circleBtnClass}`}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Conversation / Empty Hero Area */}
      <div className="flex-1 overflow-y-auto px-4 pb-3 space-y-4">
        {messages.length === 0 ? (
          <div className="min-h-full flex flex-col justify-between gap-5 py-2">
            {/* Hero Orb & Greeting */}
            <div className="flex flex-col items-center text-center pt-2 gap-2">
              <SabanaAiOrb size="lg" />
              <p className={`text-[13px] font-medium mt-2 ${mutedText}`}>
                Halo, {displayName}
              </p>
              <h2 className="font-display text-[25px] sm:text-[27px] font-semibold tracking-[-0.03em] leading-[1.15]">
                Ada yang bisa{' '}
                <span className={`font-editorial italic font-normal ${isDark ? 'text-[#34D399]' : 'text-[#1F7A72]'}`}>
                  dibantu
                </span>
                <br />
                hari ini?
              </h2>
            </div>

            {/* Quick Actions + Compact Prompt Chips */}
            <div className="space-y-3 mt-auto">
              <div className={`rounded-[20px] border overflow-hidden ${cardSurface}`}>
                {BENTO_ACTIONS.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => void submitQuestion(item.query)}
                      className={`apple-pressable w-full px-3.5 py-3 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                        idx > 0 ? `border-t ${isDark ? 'border-white/8' : 'border-black/[0.06]'}` : ''
                      } ${isDark ? 'hover:bg-white/5' : 'hover:bg-black/[0.02]'}`}
                    >
                      <span
                        className={`w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0 ${
                          item.tone === 'emerald'
                            ? isDark
                              ? 'bg-[#2DD4BF]/16 text-[#2DD4BF]'
                              : 'bg-[#1F7A72]/14 text-[#1F7A72]'
                            : isDark
                              ? 'bg-[#F87171]/16 text-[#F87171]'
                              : 'bg-[#E63C3A]/12 text-[#D93829]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-[13px] font-bold leading-snug tracking-[-0.01em]">
                          {item.title}
                        </span>
                        <span className={`block text-[11px] leading-snug mt-0.5 ${mutedText}`}>
                          {item.desc}
                        </span>
                      </span>
                      <ArrowRight className={`w-3.5 h-3.5 shrink-0 ${mutedText}`} />
                    </button>
                  );
                })}

                {onOpenQuickOrder && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(8);
                      onOpenQuickOrder();
                    }}
                    className={`apple-pressable w-full px-3.5 py-3 flex items-center gap-3 text-left transition-colors cursor-pointer border-t ${
                      isDark
                        ? 'border-white/8 hover:bg-white/5'
                        : 'border-black/[0.06] hover:bg-black/[0.02]'
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0 ${isDark ? 'bg-[#2DD4BF]/16 text-[#2DD4BF]' : 'bg-[#1F7A72]/14 text-[#1F7A72]'
                        }`}
                    >
                      <MessageSquarePlus className="w-4 h-4" />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13px] font-bold leading-snug">
                        Catat Pesanan dari Chat WA
                      </span>
                      <span className={`block text-[11px] leading-snug mt-0.5 ${mutedText}`}>
                        Tempel chat pelanggan, AI susun drafnya
                      </span>
                    </span>
                    <ArrowRight className={`w-3.5 h-3.5 shrink-0 ${mutedText}`} />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {QUICK_PROMPTS.slice(0, 2).map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => void submitQuestion(chip.query)}
                    className={`apple-pressable px-3 py-1.5 rounded-full border text-[11.5px] font-semibold cursor-pointer transition-colors ${
                      isDark
                        ? 'bg-white/8 border-white/12 text-[#C4DAD8] hover:bg-white/14'
                        : 'bg-white/80 border-[#0D2423]/8 text-[#254240] hover:bg-white'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.role === 'staff') {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div
                    className="max-w-[84%] rounded-[20px] rounded-br-[6px] px-4 py-2.5 text-[13.5px] leading-relaxed text-[#FFFFFF] sabana-hero-profil sabana-no-pattern shadow-[0_8px_20px_rgba(46,31,20,0.24)]"
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                    <span className="block mt-1 text-[10px] opacity-75 text-right tabular-nums">
                      {formatMessageTime(msg.timestamp)}
                    </span>
                  </div>
                </div>
              );
            }

            const resp = msg.response;
            const status = resp?.status;

            return (
              <div key={msg.id} className="flex items-start gap-2">
                <SabanaAiOrb size="xs" className="mt-1" />
                <div className={`flex-1 min-w-0 rounded-[20px] rounded-tl-[6px] border px-3.5 py-3 ${cardSurface}`}>
                  <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap break-words">
                    {msg.text}
                  </p>

                  {status === 'answered' && resp?.data && (
                    <AssistantDataCard
                      card={resp.data}
                      isDark={isDark}
                      onNavigateTarget={handleNavigateTarget}
                    />
                  )}

                  {resp?.options && resp.options.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {resp.options.map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => handleOptionSelect(opt)}
                          className={`apple-pressable px-3 py-1.5 rounded-full text-[11.5px] font-semibold border transition-colors cursor-pointer ${
                            isDark
                              ? 'bg-white/10 border-white/18 hover:bg-white/18 text-[#FFFFFF]'
                              : 'bg-[#1F7A72]/10 border-[#1F7A72]/20 hover:bg-[#1F7A72]/16 text-[#0D2B2A]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {status === 'rejected' && (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      {msg.redirectToQuickOrder && onOpenQuickOrder ? (
                        <button
                          type="button"
                          onClick={() => onOpenQuickOrder(msg.originalQuery)}
                          className={`apple-pressable px-3.5 py-1.5 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${isDark
                            ? 'bg-[#E7E1CE] text-[#2E1F14] hover:brightness-95'
                            : 'bg-[#2E1F14] text-[#F7F5EE] hover:bg-[#3B281A]'
                            }`}
                        >
                          <span>Catat di Tambah Pesanan</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      ) : resp?.meta?.args?.failure_kind === 'validation' ? (
                        <span className={`text-[11px] ${mutedText}`}>
                          Periksa kembali panjang atau isi pertanyaan.
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleNavigateTarget('pesanan')}
                            className={`apple-pressable px-3 py-1.5 rounded-full text-[11.5px] font-semibold border cursor-pointer ${
                              isDark
                                ? 'bg-white/10 border-white/18 text-[#FFFFFF]'
                                : 'bg-black/5 border-black/10 text-[#141414]'
                            }`}
                          >
                            Menu Pesanan
                          </button>
                          <button
                            type="button"
                            onClick={() => handleNavigateTarget('stok')}
                            className={`apple-pressable px-3 py-1.5 rounded-full text-[11.5px] font-semibold border cursor-pointer ${
                              isDark
                                ? 'bg-white/10 border-white/18 text-[#FFFFFF]'
                                : 'bg-black/5 border-black/10 text-[#141414]'
                            }`}
                          >
                            Menu Stok
                          </button>
                        </div>
                      )}
                      {resp?.meta?.args?.failure_kind === 'validation' && resp?.meta?.request_id && (
                        <span className={`font-mono text-[10px] tabular-nums ${mutedText}`}>
                          ID: {resp.meta.request_id.slice(0, 8)}
                        </span>
                      )}
                    </div>
                  )}

                  {status === 'error' && (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      {resp?.meta?.args?.retryable !== false && msg.originalQuery ? (
                        <button
                          type="button"
                          onClick={() => void submitQuestion(msg.originalQuery!)}
                          className="apple-pressable px-3.5 py-1.5 rounded-full bg-[#E63C3A] hover:bg-[#C92E2C] text-[#FFFFFF] text-[11.5px] font-semibold cursor-pointer transition-colors"
                        >
                          Coba Lagi
                        </button>
                      ) : (
                        <span className={`text-[11px] ${mutedText}`}>
                          Silakan cek menu Pesanan atau Stok sementara waktu.
                        </span>
                      )}
                      {resp?.meta?.request_id && (
                        <span className={`font-mono text-[10px] tabular-nums ${mutedText}`}>
                          ID: {resp.meta.request_id.slice(0, 8)}
                        </span>
                      )}
                    </div>
                  )}

                  {status === 'answered' && (
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void handleCopyAnswer(msg)}
                          aria-label="Salin jawaban"
                          className={`apple-pressable p-1.5 rounded-full transition-colors cursor-pointer ${
                            isDark ? 'hover:bg-white/10 text-[#9AB7B5]' : 'hover:bg-black/5 text-[#4A6B68]'
                          }`}
                        >
                          {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-[#1F7A72]" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        {resp?.meta.request_id && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleFeedback(msg, 'correct')}
                              aria-pressed={msg.feedback === 'correct'}
                              aria-label="Jawaban benar"
                              className={`apple-pressable p-1.5 rounded-full transition-colors cursor-pointer ${
                                msg.feedback === 'correct'
                                  ? 'bg-[#1F7A72] text-[#FFFFFF]'
                                  : isDark
                                    ? 'hover:bg-white/10 text-[#9AB7B5]'
                                    : 'hover:bg-black/5 text-[#4A6B68]'
                              }`}
                            >
                              <ThumbsUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleFeedback(msg, 'incorrect')}
                              aria-pressed={msg.feedback === 'incorrect'}
                              aria-label="Jawaban salah"
                              className={`apple-pressable p-1.5 rounded-full transition-colors cursor-pointer ${
                                msg.feedback === 'incorrect'
                                  ? 'bg-[#E63C3A] text-[#FFFFFF]'
                                  : isDark
                                    ? 'hover:bg-white/10 text-[#9AB7B5]'
                                    : 'hover:bg-black/5 text-[#4A6B68]'
                              }`}
                            >
                              <ThumbsDown className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                      <span className={`text-[10.5px] font-medium ${mutedText}`}>
                        Terverifikasi · Data Live
                      </span>
                    </div>
                  )}

                  {msg.feedback === 'incorrect' && (
                    <p className={`mt-1.5 text-[11px] ${mutedText}`}>
                      Terima kasih koreksinya. Coba ajukan ulang pertanyaan dengan kalimat atau nama alat yang lebih spesifik.
                    </p>
                  )}
                </div>
              </div>
            );
          })
        )}

        {isSending && (
          <div className="flex items-start gap-2">
            <SabanaAiOrb size="xs" className="mt-1" />
            <div className={`rounded-[20px] rounded-tl-[6px] border px-4 py-3 inline-flex items-center gap-1.5 ${cardSurface}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 animate-bounce [animation-delay:120ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 animate-bounce [animation-delay:240ms]" />
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Bottom Context Strip & Pill Composer */}
      <footer
        className={`relative shrink-0 px-4 pt-2 ${
          mode === 'mobile-sheet'
            ? 'pb-[max(0.9rem,env(safe-area-inset-bottom))]'
            : 'pb-4'
        }`}
      >
        <AnimatePresence>
          {showQuickDrawer && (
            <motion.div
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.96 }}
              transition={APPLE_SPRING_DEFAULT}
              style={{ transformOrigin: 'bottom left' }}
              className="mb-2 px-0.5 flex flex-wrap gap-1.5"
            >
              {QUICK_PROMPTS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => void submitQuestion(chip.query)}
                  className={`apple-pressable px-3 py-1.5 rounded-full border text-[11.5px] font-semibold cursor-pointer ${
                    isDark
                      ? 'bg-white/8 border-white/14 text-[#EEF6F5] hover:bg-white/14'
                      : 'bg-[#F3F8F6] border-[#0D2423]/10 text-[#0D2423] hover:bg-[#E6EFE8]'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center justify-between px-2 pb-2 text-[11px] font-semibold">
          <span className={`inline-flex items-center gap-1.5 ${isDark ? 'text-[#A7A88D]' : 'text-[#39423D]'}`}>
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>
              {isMockAssistant() ? 'Mode simulasi asisten (lokal)' : 'Terhubung ke database Sabana'}
            </span>
          </span>
          <span
            className={`text-[10.5px] font-semibold tabular-nums ${
              isDark
                ? 'text-[#A7A88D]'
                : 'text-[#575550]'
            }`}
          >
            {stocks.length} stok · {orders.length} pesanan
          </span>
        </div>

        {charCount >= 400 && (
          <div
            className={`mb-1.5 px-2 text-[11px] font-semibold flex items-center justify-between ${
              isOverLimit ? 'text-[#E63C3A]' : 'text-[#B47B15] dark:text-[#FCD34D]'
            }`}
          >
            <span>
              {isOverLimit
                ? 'Melebihi batas 500 karakter — gunakan Tambah Pesanan AI jika salin chat WA.'
                : 'Mendekati batas panjang pertanyaan'}
            </span>
            <span className="tabular-nums">
              {charCount}/{ASSISTANT_MAX_CHARS}
            </span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitQuestion(inputValue);
          }}
          className={`flex items-center gap-2 rounded-full border pl-2.5 pr-1.5 py-1.5 ${
            isDark
              ? 'bg-[#122225]/96 border-white/16 focus-within:border-[#2DD4BF]/50 shadow-[0_10px_28px_rgba(0,0,0,0.4)]'
              : 'bg-[#FFFFFF]/96 border-[#0D2423]/10 focus-within:border-[#1F7A72]/45 shadow-[0_10px_28px_rgba(10,30,29,0.10)]'
          }`}
        >
          <SabanaAiOrb size="sm" />
          <button
            type="button"
            onClick={() => setShowQuickDrawer((prev) => !prev)}
            aria-label="Tampilkan contoh pertanyaan cepat"
            className={`apple-pressable w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
              isDark
                ? 'text-[#9AB7B5] hover:bg-white/10'
                : 'text-[#4A6B68] hover:bg-black/5'
            }`}
          >
            <Plus className={`w-4 h-4 transition-transform duration-200 ${showQuickDrawer ? 'rotate-45' : ''}`} />
          </button>
          <textarea
            ref={textareaRef}
            rows={1}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void submitQuestion(inputValue);
              }
            }}
            placeholder="Tanya apa saja..."
            aria-label="Tulis pertanyaan untuk Asisten Sabana"
            className={`flex-1 bg-transparent resize-none max-h-24 py-1 text-base lg:text-[13.5px] leading-snug focus:outline-none ${
              isDark ? 'placeholder:text-[#7D9B99]' : 'placeholder:text-[#5E7B79]'
            }`}
          />
          <button
            type="submit"
            disabled={isSending || !inputValue.trim()}
            aria-label="Kirim pertanyaan"
            className={`apple-pressable w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              isOverLimit
                ? 'bg-[#E63C3A] text-[#FFFFFF]'
                : isDark
                  ? 'bg-[#E7E1CE] text-[#2E1F14] hover:brightness-95'
                  : 'bg-[#2E1F14] text-[#F7F5EE] hover:bg-[#3B281A]'
            }`}
          >
            <ArrowUp className="w-4 h-4 stroke-[2.4]" />
          </button>
        </form>
      </footer>
    </div>
  );

  if (mode === 'desktop-drawer') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Asisten AI Pegawai Sabana Adventure"
        className="fixed inset-0 z-[75] flex justify-end bg-black/40 backdrop-blur-[2px]"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div
          initial={prefersReduced ? { opacity: 0 } : { x: '100%' }}
          animate={{ x: 0, opacity: 1 }}
          transition={APPLE_SPRING_DEFAULT}
          className="w-full max-w-[430px] h-full shadow-2xl border-l border-white/20 overflow-hidden"
        >
          {bodyContent}
        </motion.div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Asisten AI Pegawai Sabana Adventure"
      className="fixed inset-0 z-[75] flex justify-center overflow-hidden"
    >
      {/* Scrim ringan tanpa blur: hanya terlihat di luar bingkai 430px pada layar lebar */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        onClick={onClose}
        className="absolute inset-0 bg-black/35"
      />
      <motion.div
        initial={prefersReduced ? { opacity: 0 } : { y: '100%' }}
        animate={prefersReduced ? { opacity: 1 } : { y: 0 }}
        exit={
          prefersReduced
            ? { opacity: 0, transition: { duration: 0.15 } }
            : { y: '100%', transition: { type: 'tween', duration: 0.26, ease: [0.4, 0, 1, 1] } }
        }
        transition={{ type: 'tween', duration: 0.34, ease: [0.32, 0.72, 0, 1] }}
        style={{ willChange: 'transform', backfaceVisibility: 'hidden' }}
        className="relative w-full max-w-[430px] h-[100dvh] flex flex-col overflow-hidden shadow-[0_-12px_40px_rgba(0,0,0,0.18)]"
      >
        {bodyContent}
      </motion.div>
    </div>
  );
};
