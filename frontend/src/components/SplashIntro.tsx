import React, { useEffect, useState } from 'react';

const INTRO_SEEN_KEY = 'sabana_intro_seen';
const INTRO_VISIBLE_MS = 1750;
const INTRO_FADE_MS = 450;

interface SplashIntroProps {
  onComplete?: () => void;
}

export const SplashIntro: React.FC<SplashIntroProps> = ({ onComplete }) => {
  const [shouldRender, setShouldRender] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(INTRO_SEEN_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [isExiting, setIsExiting] = useState(false);

  const dismiss = () => {
    if (isExiting) return;
    setIsExiting(true);
    try {
      window.sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
  };

  useEffect(() => {
    if (!shouldRender) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const visibleDuration = prefersReduced ? 450 : INTRO_VISIBLE_MS;

    const exitTimer = window.setTimeout(() => {
      dismiss();
    }, visibleDuration);

    return () => window.clearTimeout(exitTimer);
  }, [shouldRender]);

  useEffect(() => {
    if (!isExiting) return;
    const unmountTimer = window.setTimeout(() => {
      setShouldRender(false);
      onComplete?.();
    }, INTRO_FADE_MS);

    return () => window.clearTimeout(unmountTimer);
  }, [isExiting, onComplete]);

  if (!shouldRender) return null;

  return (
    <div
      role="status"
      aria-label="Memuat Sabana Adventure"
      onClick={dismiss}
      className={`fixed inset-0 z-[100] h-dvh w-screen overflow-hidden bg-[#0F1F17] text-[#F2F4EC] flex flex-col items-center justify-between pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] select-none cursor-pointer transition-all duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isExiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Atmospheric Radial Glow & Topographic Horizon */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(62, 90, 63, 0.34) 0%, rgba(30, 58, 46, 0.22) 38%, rgba(15, 31, 23, 0.96) 76%)',
        }}
      />

      {/* Subtle Expanding Summit Rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] h-[320px] sm:w-[440px] sm:h-[440px] rounded-full border border-[#6B7F67]/20 sabana-splash-ring"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] sm:w-[640px] sm:h-[640px] rounded-full border border-[#3E5A3F]/15 sabana-splash-ring-delayed"
      />

      {/* Top Spacer */}
      <div className="h-8 shrink-0" />

      {/* Center Emblem + Brand Reveal */}
      <div className="relative z-10 flex flex-col items-center text-center px-6">
        <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-[28px] bg-[#1E3A2E] border border-[#6B7F67]/35 shadow-[0_20px_60px_rgba(0,0,0,0.5)] flex items-center justify-center sabana-splash-emblem">
          <svg
            viewBox="0 0 1024 1024"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-16 h-16 sm:w-20 sm:h-20"
            aria-hidden="true"
          >
            <path
              className="sabana-peak sabana-peak-1"
              d="M527.271 160C528.858 161.711 533.614 170.026 535.104 172.531L550.428 198.209L618.184 311.464C611.177 325.108 598.69 345.139 590.712 358.525L540.47 442.63L539.939 443.257C537.754 442.031 459.717 306.216 450.902 291.147C455.785 280.799 467.821 261.762 474.063 250.96C491.517 220.441 509.25 190.119 527.271 160Z"
              fill="#EEE7CC"
            />
            <path
              className="sabana-peak sabana-peak-2"
              d="M168 543.497C234.572 434.171 300.622 324.465 366.146 214.383C372.15 223.034 381.6 240.299 387.215 249.899L430.076 323.432L489.345 425.223C497.677 439.677 509.117 458.114 516.489 472.624C509.676 483.351 502.929 495.732 496.092 506.836C492.442 501.273 489.734 496.819 486.41 491.031C456.271 443.521 426.554 394.671 396.116 347.548L323.547 468.916C315.27 483.015 306.924 497.066 298.511 511.068C297.152 513.337 290.266 525.192 289.182 526.463L279.131 543.356L168 543.497Z"
              fill="#EEE7CC"
            />
            <path
              className="sabana-peak sabana-peak-3"
              d="M516.694 538.042C529.093 519.52 541.523 498.146 553.436 479.051L641.047 337.717L666.422 296.82C668.828 292.913 678.099 275.532 681.333 275.042L682.701 277.132C724.031 345.311 765.013 413.728 805.654 482.379L838.422 536.987C843.378 545.207 851.399 557.645 855.571 565.977H747.695C730.428 538.793 711.328 506.517 695.062 479.051C681.874 460.366 665.721 428.628 652.663 410.305C619.677 463.046 577.151 528.225 544.314 580.917C535.143 568.541 525.331 551.201 516.694 538.042Z"
              fill="#EEE7CC"
            />
            <path
              className="sabana-peak sabana-peak-4"
              d="M168 798C171.8 792.812 176.697 783.5 180.316 777.627C186.972 766.839 193.603 755.924 200.021 744.969L245.688 668.219C295.04 583.581 345.127 499.464 395.944 415.882C438.816 483.011 481.123 552.338 523.12 620.217L512.105 638.368C510.222 641.807 508.219 645.159 506.112 648.432L448.93 744.829C446.219 749.412 430.915 776.869 427.843 780.128C425.047 785.456 420.614 792.486 417.53 798H168Z"
              fill="#C7CBB8"
            />
            <path
              className="sabana-peak sabana-peak-5"
              d="M652.534 469.569C654.308 471.492 666.186 492.967 668.216 496.549L703.309 558.059C749.027 637.607 794.283 717.53 839.071 797.831L659.66 797.878H460.771C465.253 791.379 648.434 477.098 652.534 469.569L524.071 705.052L611.789 544.165C611.789 544.165 638.848 493.661 652.534 469.569Z"
              fill="#C7CBB8"
            />
          </svg>
        </div>

        <div className="mt-6 space-y-1.5 sabana-splash-wordmark">
          <div className="inline-flex items-baseline gap-2 uppercase text-[24px] sm:text-[28px] leading-none">
            <span className="font-sabana-brand font-normal text-[#F2F4EC] tracking-[0.08em]">
              SABANA
            </span>
            <span className="font-sabana-subtitle font-bold text-[#C7CBB8] tracking-[0.12em]">
              ADVENTURE
            </span>
          </div>
          <p className="text-[12px] sm:text-[13px] font-medium text-[#A4AE9D] tracking-[0.04em]">
            Alat Terawat &middot; Sewa Terkendali
          </p>
        </div>
      </div>

      {/* Bottom Progress Indicator + Skip Hint */}
      <div className="relative z-10 w-full max-w-[200px] pb-7 px-4 flex flex-col items-center gap-2.5">
        <div className="w-full h-1 rounded-full bg-[#3D4337]/60 overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-[#3E5A3F] via-[#6B7F67] to-[#C7CBB8] sabana-splash-progress" />
        </div>
        <span className="text-[10px] font-medium text-[#A4AE9D]/75 tracking-wide">
          Ketuk layar untuk lewati
        </span>
      </div>
    </div>
  );
};
