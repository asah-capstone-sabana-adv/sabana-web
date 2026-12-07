import React, { useEffect, useRef, useState } from 'react';

const INTRO_SEEN_KEY = 'sabana_intro_seen';
const INTRO_VISIBLE_MS = 1250;
const INTRO_FADE_MS = 760;

interface SplashIntroProps {
  transitionMode?: 'fade' | 'welcome-glide';
  onStartExit?: () => void;
  onComplete?: () => void;
}

export const SplashIntro: React.FC<SplashIntroProps> = ({
  transitionMode = 'fade',
  onStartExit,
  onComplete,
}) => {
  const [shouldRender, setShouldRender] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(INTRO_SEEN_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [isExiting, setIsExiting] = useState(false);
  const [glideTransform, setGlideTransform] = useState<string | null>(null);
  const emblemRef = useRef<HTMLDivElement>(null);

  const dismiss = () => {
    if (isExiting) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (transitionMode === 'welcome-glide' && !prefersReduced && emblemRef.current) {
      const targetEl = document.querySelector<HTMLElement>('[data-sabana-welcome-logo="emblem"]');
      if (targetEl) {
        const src = emblemRef.current.getBoundingClientRect();
        const dst = targetEl.getBoundingClientRect();
        if (src.width > 0 && dst.width > 0) {
          const dx = (dst.left + dst.width / 2) - (src.left + src.width / 2);
          const dy = (dst.top + dst.height / 2) - (src.top + src.height / 2);
          const scale = dst.width / src.width;
          setGlideTransform(`translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`);
        }
      }
    }
    setIsExiting(true);
    onStartExit?.();
    try {
      window.sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
  };

  useEffect(() => {
    if (!shouldRender) return;

    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    const resetViewportScroll = () => {
      window.scrollTo(0, 0);
    };
    resetViewportScroll();

    const vv = window.visualViewport;
    vv?.addEventListener('resize', resetViewportScroll);
    vv?.addEventListener('scroll', resetViewportScroll);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const visibleDuration = prefersReduced ? 450 : INTRO_VISIBLE_MS;

    const exitTimer = window.setTimeout(() => {
      dismiss();
    }, visibleDuration);

    return () => {
      window.clearTimeout(exitTimer);
      vv?.removeEventListener('resize', resetViewportScroll);
      vv?.removeEventListener('scroll', resetViewportScroll);
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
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

  const isWelcomeGlide = transitionMode === 'welcome-glide';

  return (
    <div
      role="status"
      aria-label="Memuat Sabana Adventure"
      onClick={dismiss}
      style={{
        bottom: 'calc(-1 * max(env(safe-area-inset-bottom, 0px), 96px))',
        minHeight: 'calc(100lvh + 96px)',
      }}
      className={`fixed inset-x-0 top-0 z-[100] w-full overflow-hidden text-[#F6F4F1] select-none cursor-pointer ${
        isWelcomeGlide
          ? isExiting
            ? 'pointer-events-none'
            : ''
          : `bg-[#161914] transition-[opacity,transform] duration-[750ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isExiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
            }`
      }`}
    >
      {/* Onboarding Background — selaras dengan halaman Selamat Datang (bleeds past bottom safe-area) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isWelcomeGlide && isExiting ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('/assets/welcome-bg.jpg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0D2B27]/45 via-[#091513]/62 to-[#070B0A]/95" />
      </div>

      {/* Inner Full-Viewport Content Frame */}
      <div className="relative z-10 w-full h-[100lvh] min-h-[100svh] flex flex-col items-center justify-between pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        {/* Top Spacer */}
        <div className="h-8 shrink-0" />

        {/* Center Emblem + Brand Reveal (FLIP pixel-accurate glide on outer wrapper, free from keyframe animation lock) */}
        <div className="flex flex-col items-center text-center px-6">
          <div
            ref={emblemRef}
            style={
              isWelcomeGlide && isExiting
                ? {
                    transform: glideTransform ?? 'translate3d(0, -26vh, 0) scale(0.62)',
                    opacity: 0,
                    transition:
                      'transform 760ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-out 580ms',
                  }
                : undefined
            }
            className="will-change-transform"
          >
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-[22px] bg-[#141414]/80 backdrop-blur-md border border-white/15 shadow-[0_18px_40px_rgba(0,0,0,0.38)] flex items-center justify-center sabana-splash-emblem">
            <svg
              viewBox="0 0 1024 1024"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-12 h-12 sm:w-14 sm:h-14"
              aria-hidden="true"
            >
              <path
                className="sabana-peak sabana-peak-1"
                d="M527.271 160C528.858 161.711 533.614 170.026 535.104 172.531L550.428 198.209L618.184 311.464C611.177 325.108 598.69 345.139 590.712 358.525L540.47 442.63L539.939 443.257C537.754 442.031 459.717 306.216 450.902 291.147C455.785 280.799 467.821 261.762 474.063 250.96C491.517 220.441 509.25 190.119 527.271 160Z"
                fill="#F6F4F1"
              />
              <path
                className="sabana-peak sabana-peak-2"
                d="M168 543.497C234.572 434.171 300.622 324.465 366.146 214.383C372.15 223.034 381.6 240.299 387.215 249.899L430.076 323.432L489.345 425.223C497.677 439.677 509.117 458.114 516.489 472.624C509.676 483.351 502.929 495.732 496.092 506.836C492.442 501.273 489.734 496.819 486.41 491.031C456.271 443.521 426.554 394.671 396.116 347.548L323.547 468.916C315.27 483.015 306.924 497.066 298.511 511.068C297.152 513.337 290.266 525.192 289.182 526.463L279.131 543.356L168 543.497Z"
                fill="#F6F4F1"
              />
              <path
                className="sabana-peak sabana-peak-3"
                d="M516.694 538.042C529.093 519.52 541.523 498.146 553.436 479.051L641.047 337.717L666.422 296.82C668.828 292.913 678.099 275.532 681.333 275.042L682.701 277.132C724.031 345.311 765.013 413.728 805.654 482.379L838.422 536.987C843.378 545.207 851.399 557.645 855.571 565.977H747.695C730.428 538.793 711.328 506.517 695.062 479.051C681.874 460.366 665.721 428.628 652.663 410.305C619.677 463.046 577.151 528.225 544.314 580.917C535.143 568.541 525.331 551.201 516.694 538.042Z"
                fill="#F6F4F1"
              />
              <path
                className="sabana-peak sabana-peak-4"
                d="M168 798C171.8 792.812 176.697 783.5 180.316 777.627C186.972 766.839 193.603 755.924 200.021 744.969L245.688 668.219C295.04 583.581 345.127 499.464 395.944 415.882C438.816 483.011 481.123 552.338 523.12 620.217L512.105 638.368C510.222 641.807 508.219 645.159 506.112 648.432L448.93 744.829C446.219 749.412 430.915 776.869 427.843 780.128C425.047 785.456 420.614 792.486 417.53 798H168Z"
                fill="#E4DED2"
              />
              <path
                className="sabana-peak sabana-peak-5"
                d="M652.534 469.569C654.308 471.492 666.186 492.967 668.216 496.549L703.309 558.059C749.027 637.607 794.283 717.53 839.071 797.831L659.66 797.878H460.771C465.253 791.379 648.434 477.098 652.534 469.569L524.071 705.052L611.789 544.165C611.789 544.165 638.848 493.661 652.534 469.569Z"
                fill="#E4DED2"
              />
            </svg>
            </div>
          </div>

          <div
            className={`mt-5 transition-[opacity,transform] duration-[220ms] ease-out ${
              isWelcomeGlide && isExiting ? 'opacity-0 -translate-y-2' : 'opacity-100 translate-y-0 sabana-splash-wordmark'
            }`}
          >
            <div className="inline-flex items-baseline gap-2 uppercase text-[21px] sm:text-[23px] leading-none text-[#F6F4F1] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
              <span className="font-sabana-brand font-normal tracking-tight text-[#F6F4F1]">SABANA</span>
              <span className="font-sabana-subtitle font-bold tracking-tight text-[#E4DED2]">ADVENTURE</span>
            </div>
          </div>
        </div>

        {/* Bottom Spacer (mirrors top spacer so emblem stays centered) */}
        <div className="h-8 shrink-0" aria-hidden="true" />
      </div>
    </div>
  );
};
