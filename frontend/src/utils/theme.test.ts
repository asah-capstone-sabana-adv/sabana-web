import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isDarkStylePreset,
  normalizeStylePreset,
  normalizeThemePreference,
  resolveTheme,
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

test('normalizeStylePreset defaults unknown values to sabana-dark and migrates legacy presets', () => {
  assert.equal(normalizeStylePreset(undefined), 'sabana-dark');
  assert.equal(normalizeStylePreset(null), 'sabana-dark');
  assert.equal(normalizeStylePreset('unknown'), 'sabana-dark');
  assert.equal(normalizeStylePreset('sabana-light'), 'sabana-light');
  assert.equal(normalizeStylePreset('sabana-dark'), 'sabana-dark');
  assert.equal(normalizeStylePreset('apple-ios'), 'sabana-light');
  assert.equal(normalizeStylePreset('apple-ios-dark'), 'sabana-dark');
  assert.equal(normalizeStylePreset('mountain-glass'), 'sabana-light');
  assert.equal(normalizeStylePreset('mountain-glass-dark'), 'sabana-dark');
  assert.equal(normalizeStylePreset('hiking-dark'), 'sabana-dark');
  assert.equal(normalizeStylePreset('cardy-light'), 'sabana-dark');
});

test('isDarkStylePreset identifies sabana-dark only', () => {
  assert.equal(isDarkStylePreset('sabana-dark'), true);
  assert.equal(isDarkStylePreset('sabana-light'), false);
});

test('toggleStyleDarkMode flips between sabana-light and sabana-dark', () => {
  assert.equal(toggleStyleDarkMode('sabana-light'), 'sabana-dark');
  assert.equal(toggleStyleDarkMode('sabana-dark'), 'sabana-light');
});
