import { useRef, type TouchEvent, type WheelEvent } from 'react';

export type SwipeDirection = 'next' | 'prev';

export interface SwipeGestureInput {
  deltaX: number;
  deltaY: number;
  elapsedMs: number;
}

const MIN_SWIPE_DISTANCE_PX = 54;
const LONG_SWIPE_DISTANCE_PX = 96;
const MAX_QUICK_SWIPE_MS = 650;
const HORIZONTAL_DOMINANCE_RATIO = 1.25;
const WHEEL_THRESHOLD_PX = 48;
const WHEEL_DOMINANCE_RATIO = 2.0;
const WHEEL_COOLDOWN_MS = 500;

/**
 * Menentukan arah perpindahan tab dari gesture geser horizontal.
 * Geser ke kiri (deltaX < 0) berarti maju ke tab berikutnya ('next'),
 * geser ke kanan (deltaX > 0) berarti kembali ke tab sebelumnya ('prev').
 */
export function detectSwipeDirection({
  deltaX,
  deltaY,
  elapsedMs,
}: SwipeGestureInput): SwipeDirection | null {
  const absX = Math.abs(deltaX);
  const absY = Math.abs(deltaY);

  if (absX < MIN_SWIPE_DISTANCE_PX) return null;
  if (absX <= absY * HORIZONTAL_DOMINANCE_RATIO) return null;
  if (elapsedMs > MAX_QUICK_SWIPE_MS && absX < LONG_SWIPE_DISTANCE_PX) {
    return null;
  }

  return deltaX < 0 ? 'next' : 'prev';
}

/**
 * Mengambil tab berikutnya/sebelumnya dari daftar tab berurutan tanpa wrap-around.
 */
export function stepOrderedTab<T>(
  tabs: readonly T[],
  current: T,
  direction: SwipeDirection
): T | null {
  const index = tabs.indexOf(current);
  if (index === -1) return null;
  const nextIndex = direction === 'next' ? index + 1 : index - 1;
  if (nextIndex < 0 || nextIndex >= tabs.length) return null;
  return tabs[nextIndex];
}

function isInteractiveFormTarget(target: EventTarget | null): boolean {
  if (!target || typeof HTMLElement === 'undefined') return false;
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'OPTION') {
    return true;
  }
  return target.isContentEditable;
}

function hasHorizontallyScrollableAncestor(
  target: EventTarget | null,
  boundary: HTMLElement | null
): boolean {
  if (!target || typeof HTMLElement === 'undefined') return false;
  let el: HTMLElement | null = target instanceof HTMLElement ? target : null;
  while (el && el !== boundary) {
    const style = window.getComputedStyle(el);
    const overflowX = style.overflowX;
    if (
      (overflowX === 'auto' || overflowX === 'scroll') &&
      el.scrollWidth > el.clientWidth + 4
    ) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

export interface UseHorizontalSwipeOptions {
  onSwipeNext?: () => void;
  onSwipePrev?: () => void;
  enabled?: boolean;
}

/**
 * Hook gesture geser kanan-kiri (touch swipe + trackpad horizontal scroll)
 * untuk berpindah antar tab/halaman tanpa mengganggu scroll vertikal maupun
 * elemen anak yang memang dapat di-scroll horizontal (seperti pill kategori/tabel).
 */
export function useHorizontalSwipe({
  onSwipeNext,
  onSwipePrev,
  enabled = true,
}: UseHorizontalSwipeOptions) {
  const touchStartRef = useRef<{
    x: number;
    y: number;
    time: number;
    blocked: boolean;
  } | null>(null);
  const lastWheelTriggerRef = useRef<number>(0);

  const onTouchStart = (e: TouchEvent<HTMLElement>) => {
    if (!enabled || e.touches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    const touch = e.touches[0];
    const blocked =
      isInteractiveFormTarget(e.target) ||
      hasHorizontallyScrollableAncestor(e.target, e.currentTarget);

    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
      blocked,
    };
  };

  const onTouchEnd = (e: TouchEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!enabled || !start || start.blocked || e.changedTouches.length === 0) {
      return;
    }

    const touch = e.changedTouches[0];
    const direction = detectSwipeDirection({
      deltaX: touch.clientX - start.x,
      deltaY: touch.clientY - start.y,
      elapsedMs: Date.now() - start.time,
    });

    if (direction === 'next') onSwipeNext?.();
    else if (direction === 'prev') onSwipePrev?.();
  };

  const onWheel = (e: WheelEvent<HTMLElement>) => {
    if (!enabled) return;
    const absX = Math.abs(e.deltaX);
    const absY = Math.abs(e.deltaY);
    if (absX < WHEEL_THRESHOLD_PX || absX <= absY * WHEEL_DOMINANCE_RATIO) {
      return;
    }
    if (
      isInteractiveFormTarget(e.target) ||
      hasHorizontallyScrollableAncestor(e.target, e.currentTarget)
    ) {
      return;
    }

    const now = Date.now();
    if (now - lastWheelTriggerRef.current < WHEEL_COOLDOWN_MS) return;
    lastWheelTriggerRef.current = now;

    if (e.deltaX > 0) onSwipeNext?.();
    else onSwipePrev?.();
  };

  return {
    onTouchStart,
    onTouchEnd,
    onWheel,
  };
}
