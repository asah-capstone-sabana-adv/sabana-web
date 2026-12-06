import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isAppleIosPreset,
  isDarkStylePreset,
  isMountainGlassPreset,
  normalizeStylePreset,
  normalizeThemePreference,
  resolveTheme,
  switchStyleFamily,
  toggleStyleDarkMode,
} from './theme';

test('normalizeThemePreference defaults unknown values to dark', () => {
  assert.equal(normalizeThemePreference(undefined), 'dark');
  assert.equal(normalizeThemePreference(null), 'dark');
  assert.equal(normalizeThemePreference('sepia'), 'dark');
  assert.equal(normalizeThemePreference('light'), 'light');
  assert.equal(normalizeThemePreference('system'), 'system');
});

test('resolveTheme respects explicit light/dark and resolves system preference', () => {
  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.equal(resolveTheme('system', true), 'dark');
  assert.equal(resolveTheme('system', false), 'light');
});

test('normalizeStylePreset defaults unknown values to apple-ios', () => {
  assert.equal(normalizeStylePreset(undefined), 'apple-ios');
  assert.equal(normalizeStylePreset(null), 'apple-ios');
  assert.equal(normalizeStylePreset('unknown'), 'apple-ios');
  assert.equal(normalizeStylePreset('apple-ios'), 'apple-ios');
  assert.equal(normalizeStylePreset('apple-ios-dark'), 'apple-ios-dark');
  assert.equal(normalizeStylePreset('hiking-dark'), 'hiking-dark');
  assert.equal(normalizeStylePreset('cardy-light'), 'cardy-light');
  assert.equal(normalizeStylePreset('forest-light'), 'forest-light');
  assert.equal(normalizeStylePreset('mountain-glass'), 'mountain-glass');
  assert.equal(normalizeStylePreset('mountain-glass-dark'), 'mountain-glass-dark');
});

test('isAppleIosPreset detects light and dark apple-ios presets only', () => {
  assert.equal(isAppleIosPreset('apple-ios'), true);
  assert.equal(isAppleIosPreset('apple-ios-dark'), true);
  assert.equal(isAppleIosPreset('mountain-glass'), false);
  assert.equal(isAppleIosPreset('cardy-light'), false);
});

test('isMountainGlassPreset detects light and dark mountain-glass presets only', () => {
  assert.equal(isMountainGlassPreset('mountain-glass'), true);
  assert.equal(isMountainGlassPreset('mountain-glass-dark'), true);
  assert.equal(isMountainGlassPreset('cardy-light'), false);
  assert.equal(isMountainGlassPreset('cardy-dark'), false);
  assert.equal(isMountainGlassPreset('forest-light'), false);
  assert.equal(isMountainGlassPreset('hiking-dark'), false);
});

test('isDarkStylePreset identifies all dark presets', () => {
  assert.equal(isDarkStylePreset('apple-ios-dark'), true);
  assert.equal(isDarkStylePreset('cardy-dark'), true);
  assert.equal(isDarkStylePreset('mountain-glass-dark'), true);
  assert.equal(isDarkStylePreset('hiking-dark'), true);
  assert.equal(isDarkStylePreset('apple-ios'), false);
  assert.equal(isDarkStylePreset('cardy-light'), false);
  assert.equal(isDarkStylePreset('mountain-glass'), false);
  assert.equal(isDarkStylePreset('forest-light'), false);
});

test('toggleStyleDarkMode flips dark mode within the active style family', () => {
  assert.equal(toggleStyleDarkMode('apple-ios'), 'apple-ios-dark');
  assert.equal(toggleStyleDarkMode('apple-ios-dark'), 'apple-ios');
  assert.equal(toggleStyleDarkMode('cardy-light'), 'cardy-dark');
  assert.equal(toggleStyleDarkMode('cardy-dark'), 'cardy-light');
  assert.equal(toggleStyleDarkMode('mountain-glass'), 'mountain-glass-dark');
  assert.equal(toggleStyleDarkMode('mountain-glass-dark'), 'mountain-glass');
  assert.equal(toggleStyleDarkMode('forest-light'), 'cardy-dark');
  assert.equal(toggleStyleDarkMode('hiking-dark'), 'cardy-light');
});

test('switchStyleFamily preserves dark/light state across Apple iOS, Cardy, and Mountain Glass', () => {
  assert.equal(switchStyleFamily('apple-ios', 'mountain-glass'), 'mountain-glass');
  assert.equal(switchStyleFamily('apple-ios-dark', 'mountain-glass'), 'mountain-glass-dark');
  assert.equal(switchStyleFamily('cardy-light', 'apple-ios'), 'apple-ios');
  assert.equal(switchStyleFamily('cardy-dark', 'apple-ios'), 'apple-ios-dark');
  assert.equal(switchStyleFamily('cardy-light', 'mountain-glass'), 'mountain-glass');
  assert.equal(switchStyleFamily('cardy-dark', 'mountain-glass'), 'mountain-glass-dark');
  assert.equal(switchStyleFamily('mountain-glass', 'cardy'), 'cardy-light');
  assert.equal(switchStyleFamily('mountain-glass-dark', 'cardy'), 'cardy-dark');
});
