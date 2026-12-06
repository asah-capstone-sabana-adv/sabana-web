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

test('normalizeStylePreset defaults unknown values to apple-ios-dark and migrates legacy presets', () => {
  assert.equal(normalizeStylePreset(undefined), 'apple-ios-dark');
  assert.equal(normalizeStylePreset(null), 'apple-ios-dark');
  assert.equal(normalizeStylePreset('unknown'), 'apple-ios-dark');
  assert.equal(normalizeStylePreset('apple-ios'), 'apple-ios');
  assert.equal(normalizeStylePreset('apple-ios-dark'), 'apple-ios-dark');
  assert.equal(normalizeStylePreset('hiking-dark'), 'apple-ios-dark');
  assert.equal(normalizeStylePreset('cardy-light'), 'apple-ios');
  assert.equal(normalizeStylePreset('cardy-dark'), 'apple-ios-dark');
  assert.equal(normalizeStylePreset('forest-light'), 'apple-ios');
  assert.equal(normalizeStylePreset('mountain-glass'), 'mountain-glass');
  assert.equal(normalizeStylePreset('mountain-glass-dark'), 'mountain-glass-dark');
});

test('isAppleIosPreset detects light and dark apple-ios presets only', () => {
  assert.equal(isAppleIosPreset('apple-ios'), true);
  assert.equal(isAppleIosPreset('apple-ios-dark'), true);
  assert.equal(isAppleIosPreset('mountain-glass'), false);
  assert.equal(isAppleIosPreset('mountain-glass-dark'), false);
});

test('isMountainGlassPreset detects light and dark mountain-glass presets only', () => {
  assert.equal(isMountainGlassPreset('mountain-glass'), true);
  assert.equal(isMountainGlassPreset('mountain-glass-dark'), true);
  assert.equal(isMountainGlassPreset('apple-ios'), false);
  assert.equal(isMountainGlassPreset('apple-ios-dark'), false);
});

test('isDarkStylePreset identifies all dark presets', () => {
  assert.equal(isDarkStylePreset('apple-ios-dark'), true);
  assert.equal(isDarkStylePreset('mountain-glass-dark'), true);
  assert.equal(isDarkStylePreset('apple-ios'), false);
  assert.equal(isDarkStylePreset('mountain-glass'), false);
});

test('toggleStyleDarkMode flips dark mode within the active style family', () => {
  assert.equal(toggleStyleDarkMode('apple-ios'), 'apple-ios-dark');
  assert.equal(toggleStyleDarkMode('apple-ios-dark'), 'apple-ios');
  assert.equal(toggleStyleDarkMode('mountain-glass'), 'mountain-glass-dark');
  assert.equal(toggleStyleDarkMode('mountain-glass-dark'), 'mountain-glass');
});

test('switchStyleFamily preserves dark/light state across Apple iOS and Mountain Glass', () => {
  assert.equal(switchStyleFamily('apple-ios', 'mountain-glass'), 'mountain-glass');
  assert.equal(switchStyleFamily('apple-ios-dark', 'mountain-glass'), 'mountain-glass-dark');
  assert.equal(switchStyleFamily('mountain-glass', 'apple-ios'), 'apple-ios');
  assert.equal(switchStyleFamily('mountain-glass-dark', 'apple-ios'), 'apple-ios-dark');
});
