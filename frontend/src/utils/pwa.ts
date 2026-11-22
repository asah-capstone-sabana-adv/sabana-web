export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
const installListeners = new Set<(available: boolean) => void>();

export function isStandaloneDisplayMode(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const mediaStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  return Boolean(mediaStandalone || nav.standalone);
}

export function isIosSafariUserAgent(userAgent: string): boolean {
  const ua = userAgent.toLowerCase();
  const isIos = /iphone|ipad|ipod/.test(ua);
  const isWebkit = /webkit/.test(ua);
  const isOtherBrowser = /crios|fxios|opios|edgios/.test(ua);
  return isIos && isWebkit && !isOtherBrowser;
}

export function canPromptInstall(): boolean {
  return deferredInstallPrompt !== null;
}

export function subscribeInstallPrompt(listener: (available: boolean) => void): () => void {
  installListeners.add(listener);
  listener(deferredInstallPrompt !== null);
  return () => {
    installListeners.delete(listener);
  };
}

export function initInstallPromptListener(): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleBeforeInstall = (event: Event) => {
    event.preventDefault();
    deferredInstallPrompt = event as BeforeInstallPromptEvent;
    installListeners.forEach((cb) => cb(true));
  };

  const handleAppInstalled = () => {
    deferredInstallPrompt = null;
    installListeners.forEach((cb) => cb(false));
  };

  window.addEventListener('beforeinstallprompt', handleBeforeInstall);
  window.addEventListener('appinstalled', handleAppInstalled);

  return () => {
    window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    window.removeEventListener('appinstalled', handleAppInstalled);
  };
}

export async function triggerInstallPrompt(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredInstallPrompt) return 'unavailable';
  await deferredInstallPrompt.prompt();
  const choice = await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installListeners.forEach((cb) => cb(false));
  return choice.outcome;
}

export function registerServiceWorker(isProd: boolean): void {
  if (!isProd || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        if (registration.waiting && navigator.serviceWorker.controller) {
          window.dispatchEvent(
            new CustomEvent('sabana:sw-update', { detail: registration })
          );
        }

        registration.addEventListener('updatefound', () => {
          const nextWorker = registration.installing;
          if (!nextWorker) return;
          nextWorker.addEventListener('statechange', () => {
            if (nextWorker.state === 'installed' && navigator.serviceWorker.controller) {
              window.dispatchEvent(
                new CustomEvent('sabana:sw-update', { detail: registration })
              );
            }
          });
        });

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            void registration.update();
          }
        });
      })
      .catch(() => {
        // Ignore SW registration failure in restricted environments
      });
  });
}

export function applyServiceWorkerUpdate(registration: ServiceWorkerRegistration): void {
  if (typeof window === 'undefined') return;

  if (registration.waiting && 'serviceWorker' in navigator) {
    let reloaded = false;
    const reloadOnce = () => {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', reloadOnce, { once: true });
    registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    setTimeout(reloadOnce, 1200);
    return;
  }

  window.location.reload();
}

export function isChunkLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = `${error.name} ${error.message}`.toLowerCase();
  return (
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('importing a module script failed') ||
    msg.includes('loading chunk') ||
    msg.includes('chunkloaderror')
  );
}
