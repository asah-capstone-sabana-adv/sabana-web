import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Loader2,
  Maximize2,
  MonitorDown,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  X,
  Zap,
} from 'lucide-react';
import {
  detectPwaPlatform,
  isPwaInstallDismissedForever,
  isPwaMarkedInstalled,
  isStandaloneDisplayMode,
  setPwaInstallDismissedForever,
  shouldShowPostLoginInstallPrompt,
  subscribeInstallPrompt,
  triggerInstallPrompt,
  type PwaPlatform,
} from '../utils/pwa';
import { normalizeStylePreset, type StylePreset } from '../utils/theme';

interface PwaInstallPromptSheetProps {
  justLoggedIn: boolean;
  onDismissSession: () => void;
  onInstalled?: () => void;
}

interface GuideStep {
  icon: React.ReactNode;
  text: React.ReactNode;
}

function getPlatformSteps(platform: PwaPlatform): { title: string; steps: GuideStep[] } {
  if (platform === 'ios-safari') {
    return {
      title: 'Cara pasang di iPhone / iPad (Safari)',
      steps: [
        {
          icon: <Share className="w-4 h-4 shrink-0" />,
          text: (
            <>
              Ketuk ikon <strong>Bagikan (Share)</strong> di bilah bawah Safari.
            </>
          ),
        },
        {
          icon: <PlusSquare className="w-4 h-4 shrink-0" />,
          text: (
            <>
              Gulir ke bawah lalu pilih <strong>Add to Home Screen</strong>.
            </>
          ),
        },
        {
          icon: <CheckCircle2 className="w-4 h-4 shrink-0" />,
          text: (
            <>
              Ketuk <strong>Add / Tambah</strong> di pojok kanan atas layar.
            </>
          ),
        },
      ],
    };
  }

  if (platform === 'ios-other') {
    return {
      title: 'Cara pasang di iPhone / iPad',
      steps: [
        {
          icon: <Smartphone className="w-4 h-4 shrink-0" />,
          text: (
            <>
              Buka alamat dashboard ini melalui aplikasi <strong>Safari</strong>.
            </>
          ),
        },
        {
          icon: <Share className="w-4 h-4 shrink-0" />,
          text: (
            <>
              Ketuk ikon <strong>Bagikan (Share)</strong> lalu pilih <strong>Add to Home Screen</strong>.
            </>
          ),
        },
        {
          icon: <CheckCircle2 className="w-4 h-4 shrink-0" />,
          text: (
            <>
              Ketuk <strong>Add</strong> agar ikon Sabana tampil di layar utama.
            </>
          ),
        },
      ],
    };
  }

  if (platform === 'android') {
    return {
      title: 'Cara pasang di Android (Chrome / Edge)',
      steps: [
        {
          icon: <MoreVertical className="w-4 h-4 shrink-0" />,
          text: (
            <>
              Ketuk menu titik tiga <strong>⋮</strong> di pojok kanan atas browser.
            </>
          ),
        },
        {
          icon: <Download className="w-4 h-4 shrink-0" />,
          text: (
            <>
              Pilih <strong>Tambahkan ke layar utama</strong> atau <strong>Install aplikasi</strong>.
            </>
          ),
        },
        {
          icon: <CheckCircle2 className="w-4 h-4 shrink-0" />,
          text: (
            <>
              Ketuk <strong>Pasang / Install</strong> untuk menyelesaikan pemasangan.
            </>
          ),
        },
      ],
    };
  }

  return {
    title: 'Cara pasang di Desktop (Chrome / Edge)',
    steps: [
      {
        icon: <MonitorDown className="w-4 h-4 shrink-0" />,
        text: (
          <>
            Klik ikon <strong>Install</strong> di ujung kanan address bar (atau menu <strong>⋮</strong> browser).
          </>
        ),
      },
      {
        icon: <Download className="w-4 h-4 shrink-0" />,
        text: (
          <>
            Pilih <strong>Pasang Sabana Adventure</strong> / <strong>Install app</strong>.
          </>
        ),
      },
      {
        icon: <CheckCircle2 className="w-4 h-4 shrink-0" />,
        text: <>Aplikasi siap dibuka langsung dari desktop atau Start Menu.</>,
      },
    ],
  };
}

export const PwaInstallPromptSheet: React.FC<PwaInstallPromptSheetProps> = ({
  justLoggedIn,
  onDismissSession,
  onInstalled,
}) => {
  const [canInstall, setCanInstall] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [dismissedNotice, setDismissedNotice] = useState(false);
  const [activeStyle, setActiveStyle] = useState<StylePreset>(() =>
    typeof document !== 'undefined'
      ? normalizeStylePreset(document.documentElement.dataset.style)
      : 'mountain-glass'
  );

  const platform: PwaPlatform =
    typeof navigator !== 'undefined' ? detectPwaPlatform(navigator.userAgent) : 'desktop';

  useEffect(() => {
    const unsubscribe = subscribeInstallPrompt(setCanInstall);
    return unsubscribe;
  }, []);

  useEffect(() => {
    const allowed = shouldShowPostLoginInstallPrompt({
      justLoggedIn,
      isStandalone: isStandaloneDisplayMode(),
      isMarkedInstalled: isPwaMarkedInstalled(),
      dismissedForever: isPwaInstallDismissedForever(),
      dismissedInSession: false,
    });

    if (!allowed) {
      setIsVisible(false);
      return;
    }

    const timer = window.setTimeout(() => {
      if (typeof document !== 'undefined') {
        setActiveStyle(normalizeStylePreset(document.documentElement.dataset.style));
      }
      setDismissedNotice(false);
      setIsVisible(true);
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [justLoggedIn]);

  useEffect(() => {
    if (!isVisible) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsVisible(false);
        onDismissSession();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, onDismissSession]);

  if (!isVisible) return null;

  const isMgLight = activeStyle === 'mountain-glass';
  const isMgDark = activeStyle === 'mountain-glass-dark';
  const isCardyDark = activeStyle === 'cardy-dark' || activeStyle === 'hiking-dark';

  const sheetSurfaceClass = isMgDark
    ? 'bg-[#0C1B1F]/95 border-[#CEE8E5]/20 text-[#EEF6F5]'
    : isMgLight
      ? 'bg-[#EEF6F5]/94 border-white/75 text-[#0D2423]'
      : isCardyDark
        ? 'bg-[#181B18]/95 border-white/12 text-[#F4F2EE]'
        : 'bg-[#FFFFFF]/96 border-black/10 text-[#141414]';

  const mutedTextClass = isMgDark
    ? 'text-[#9AB7B5]'
    : isMgLight
      ? 'text-[#294644]'
      : isCardyDark
        ? 'text-[#A8A49B]'
        : 'text-[#57534E]';

  const stepCardClass = isMgDark
    ? 'bg-white/8 border-[#CEE8E5]/14'
    : isMgLight
      ? 'bg-white/60 border-white/70'
      : isCardyDark
        ? 'bg-[#222622] border-white/10'
        : 'bg-[#F6F4F1] border-black/6';

  const chipClass = isMgDark
    ? 'bg-white/10 border-[#CEE8E5]/18 text-[#D8ECEA]'
    : isMgLight
      ? 'bg-white/55 border-white/70 text-[#0D2423]'
      : isCardyDark
        ? 'bg-white/10 border-white/10 text-[#E7E4DC]'
        : 'bg-[#F4F1EB] border-black/6 text-[#141414]';

  const primaryBtnClass = isMgDark
    ? 'bg-[#EAF4F2] hover:bg-[#FFFFFF] text-[#0A2221]'
    : isMgLight
      ? 'bg-[#0D2B2A] hover:bg-[#163E3C] text-[#F4FAF9]'
      : isCardyDark
        ? 'bg-[#F4F2EE] hover:bg-[#FFFFFF] text-[#111111]'
        : 'bg-[#141414] hover:bg-[#262626] text-[#FFFFFF]';

  const secondaryBtnClass = isMgDark
    ? 'bg-white/10 hover:bg-white/16 text-[#EEF6F5]'
    : isMgLight
      ? 'bg-white/55 hover:bg-white/75 border border-white/70 text-[#0D2423]'
      : isCardyDark
        ? 'bg-white/10 hover:bg-white/16 text-[#F4F2EE]'
        : 'bg-[#E4DED2] hover:bg-[#DBD3C4] text-[#141414]';

  const closeBtnClass = isMgDark || isCardyDark
    ? 'bg-white/10 hover:bg-white/18 text-[#F4F2EE]'
    : isMgLight
      ? 'bg-white/60 hover:bg-white/80 text-[#0D2423]'
      : 'bg-[#F4F1EB] hover:bg-[#E4DED2] text-[#141414]';

  const handleCloseSession = () => {
    setIsVisible(false);
    onDismissSession();
  };

  const handleDismissForever = () => {
    setPwaInstallDismissedForever();
    setIsVisible(false);
    onDismissSession();
  };

  const handleOneTapInstall = async () => {
    if (isInstalling) return;
    setIsInstalling(true);
    try {
      const outcome = await triggerInstallPrompt();
      if (outcome === 'accepted') {
        setIsVisible(false);
        onInstalled?.();
      } else if (outcome === 'dismissed') {
        setDismissedNotice(true);
      }
    } finally {
      setIsInstalling(false);
    }
  };

  const guide = getPlatformSteps(platform);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-title"
      onClick={handleCloseSession}
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-[520px] rounded-t-[28px] border-t backdrop-blur-2xl px-5 pt-2.5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-4 shadow-[0_-18px_48px_rgba(0,0,0,0.3)] ${sheetSurfaceClass}`}
      >
        <div className="flex justify-center">
          <span
            className={`w-10 h-1 rounded-full ${isMgDark || isCardyDark ? 'bg-white/25' : 'bg-black/15'}`}
          />
        </div>

        {/* Header Row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-[15px] bg-[#0D2B2A] border border-white/20 shadow-md flex items-center justify-center shrink-0">
              <svg
                viewBox="0 0 1024 1024"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-7 h-7"
                aria-hidden="true"
              >
                <path
                  d="M527.271 160C528.858 161.711 533.614 170.026 535.104 172.531L550.428 198.209L618.184 311.464C611.177 325.108 598.69 345.139 590.712 358.525L540.47 442.63L539.939 443.257C537.754 442.031 459.717 306.216 450.902 291.147C455.785 280.799 467.821 261.762 474.063 250.96C491.517 220.441 509.25 190.119 527.271 160Z"
                  fill="#F6F4F1"
                />
                <path
                  d="M168 543.497C234.572 434.171 300.622 324.465 366.146 214.383C372.15 223.034 381.6 240.299 387.215 249.899L430.076 323.432L489.345 425.223C497.677 439.677 509.117 458.114 516.489 472.624C509.676 483.351 502.929 495.732 496.092 506.836C492.442 501.273 489.734 496.819 486.41 491.031C456.271 443.521 426.554 394.671 396.116 347.548L323.547 468.916C315.27 483.015 306.924 497.066 298.511 511.068C297.152 513.337 290.266 525.192 289.182 526.463L279.131 543.356L168 543.497Z"
                  fill="#F6F4F1"
                />
                <path
                  d="M516.694 538.042C529.093 519.52 541.523 498.146 553.436 479.051L641.047 337.717L666.422 296.82C668.828 292.913 678.099 275.532 681.333 275.042L682.701 277.132C724.031 345.311 765.013 413.728 805.654 482.379L838.422 536.987C843.378 545.207 851.399 557.645 855.571 565.977H747.695C730.428 538.793 711.328 506.517 695.062 479.051C681.874 460.366 665.721 428.628 652.663 410.305C619.677 463.046 577.151 528.225 544.314 580.917C535.143 568.541 525.331 551.201 516.694 538.042Z"
                  fill="#F6F4F1"
                />
                <path
                  d="M168 798C171.8 792.812 176.697 783.5 180.316 777.627C186.972 766.839 193.603 755.924 200.021 744.969L245.688 668.219C295.04 583.581 345.127 499.464 395.944 415.882C438.816 483.011 481.123 552.338 523.12 620.217L512.105 638.368C510.222 641.807 508.219 645.159 506.112 648.432L448.93 744.829C446.219 749.412 430.915 776.869 427.843 780.128C425.047 785.456 420.614 792.486 417.53 798H168Z"
                  fill="#E4DED2"
                />
                <path
                  d="M652.534 469.569C654.308 471.492 666.186 492.967 668.216 496.549L703.309 558.059C749.027 637.607 794.283 717.53 839.071 797.831L659.66 797.878H460.771C465.253 791.379 648.434 477.098 652.534 469.569L524.071 705.052L611.789 544.165C611.789 544.165 638.848 493.661 652.534 469.569Z"
                  fill="#E4DED2"
                />
              </svg>
            </div>
            <div className="min-w-0">
              <h3
                id="pwa-install-title"
                className="font-display text-[17px] font-extrabold tracking-[-0.02em] leading-snug"
              >
                Pasang Aplikasi Sabana
              </h3>
              <p className={`text-[12px] mt-0.5 leading-snug ${mutedTextClass}`}>
                Buka dashboard lebih cepat layar penuh langsung dari layar utama.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCloseSession}
            aria-label="Tutup petunjuk pasang aplikasi"
            className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors shrink-0 ${closeBtnClass}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Feature Chips */}
        <div className="flex items-center gap-2 text-[11px] font-semibold">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border ${chipClass}`}>
            <Maximize2 className="w-3.5 h-3.5 text-[#14B8A6]" />
            <span>Layar Penuh</span>
          </span>
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border ${chipClass}`}>
            <Zap className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>Akses 1 Ketukan</span>
          </span>
        </div>

        {/* 1-Tap Prompt OR Platform Visual Guide */}
        {canInstall ? (
          <div className="space-y-2.5">
            {dismissedNotice && (
              <div className={`text-[11.5px] px-3.5 py-2 rounded-[14px] border ${stepCardClass} ${mutedTextClass}`}>
                Pemasangan dibatalkan. Anda masih bisa memasang kapan saja dari tombol di bawah atau menu <strong>Pengaturan &rarr; Aplikasi PWA</strong>.
              </div>
            )}
            <div className="flex flex-col sm:flex-row items-stretch gap-2">
              <button
                type="button"
                disabled={isInstalling}
                onClick={handleOneTapInstall}
                className={`flex-1 min-h-[46px] px-5 rounded-full text-[13.5px] font-bold flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99] disabled:opacity-60 ${primaryBtnClass}`}
              >
                {isInstalling ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memasang...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Pasang Sekarang</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleCloseSession}
                className={`min-h-[46px] px-5 rounded-full text-[13px] font-semibold cursor-pointer transition-colors ${secondaryBtnClass}`}
              >
                Nanti Saja
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className={`text-[11px] font-bold uppercase tracking-[0.06em] ${mutedTextClass}`}>
              {guide.title}
            </div>
            <div className="space-y-2">
              {guide.steps.map((step, idx) => (
                <div
                  key={idx}
                  className={`rounded-[16px] border px-3.5 py-2.5 flex items-center gap-3 ${stepCardClass}`}
                >
                  <span
                    className={`w-7 h-7 rounded-full text-[11px] font-bold tabular-nums flex items-center justify-center shrink-0 ${primaryBtnClass}`}
                  >
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0 text-[12px] leading-snug">{step.text}</div>
                  <span className={`shrink-0 opacity-80 ${mutedTextClass}`}>{step.icon}</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleCloseSession}
              className={`w-full min-h-[44px] px-5 rounded-full text-[13px] font-bold cursor-pointer transition-all active:scale-[0.99] ${primaryBtnClass}`}
            >
              Mengerti, Nanti Saja
            </button>
          </div>
        )}

        {/* Permanent Dismiss Link */}
        <div className="flex justify-center pt-0.5">
          <button
            type="button"
            onClick={handleDismissForever}
            className={`text-[11.5px] font-medium hover:underline cursor-pointer ${mutedTextClass}`}
          >
            Jangan ingatkan lagi
          </button>
        </div>
      </div>
    </div>
  );
};
