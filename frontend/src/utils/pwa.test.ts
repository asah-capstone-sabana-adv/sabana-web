import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectPwaPlatform,
  isIosSafariUserAgent,
  canPromptInstall,
  triggerInstallPrompt,
  isChunkLoadError,
  shouldShowPostLoginInstallPrompt,
} from './pwa';

test('isIosSafariUserAgent detects iOS Safari and excludes Chrome/Firefox on iOS', () => {
  const iosSafari =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
  const iosChrome =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/125.0.0.0 Mobile/15E148 Safari/604.1';
  const androidChrome =
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36';

  assert.equal(isIosSafariUserAgent(iosSafari), true);
  assert.equal(isIosSafariUserAgent(iosChrome), false);
  assert.equal(isIosSafariUserAgent(androidChrome), false);
});

test('detectPwaPlatform classifies iOS Safari, other iOS browsers, Android, and desktop', () => {
  const iosSafari =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
  const iosChrome =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/125.0.0.0 Mobile/15E148 Safari/604.1';
  const androidChrome =
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36';
  const desktopEdge =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36 Edg/125.0.0.0';

  assert.equal(detectPwaPlatform(iosSafari), 'ios-safari');
  assert.equal(detectPwaPlatform(iosChrome), 'ios-other');
  assert.equal(detectPwaPlatform(androidChrome), 'android');
  assert.equal(detectPwaPlatform(desktopEdge), 'desktop');
});

test('shouldShowPostLoginInstallPrompt only allows fresh login when uninstalled and not dismissed', () => {
  const base = {
    justLoggedIn: true,
    isStandalone: false,
    isMarkedInstalled: false,
    dismissedForever: false,
    dismissedInSession: false,
  };
  assert.equal(shouldShowPostLoginInstallPrompt(base), true);
  assert.equal(shouldShowPostLoginInstallPrompt({ ...base, justLoggedIn: false }), false);
  assert.equal(shouldShowPostLoginInstallPrompt({ ...base, isStandalone: true }), false);
  assert.equal(shouldShowPostLoginInstallPrompt({ ...base, isMarkedInstalled: true }), false);
  assert.equal(shouldShowPostLoginInstallPrompt({ ...base, dismissedForever: true }), false);
  assert.equal(shouldShowPostLoginInstallPrompt({ ...base, dismissedInSession: true }), false);
});

test('triggerInstallPrompt returns unavailable when no deferred prompt exists', async () => {
  assert.equal(canPromptInstall(), false);
  const result = await triggerInstallPrompt();
  assert.equal(result, 'unavailable');
});

test('isChunkLoadError detects stale Vite dynamic import failures', () => {
  assert.equal(
    isChunkLoadError(new Error('Failed to fetch dynamically imported module: /assets/foo.js')),
    true
  );
  assert.equal(isChunkLoadError(new Error('Network request failed')), false);
});
