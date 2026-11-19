import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeThemePreference, resolveTheme } from './theme';

test('normalizeThemePreference defaults unknown values to light', () => {
  assert.equal(normalizeThemePreference(undefined), 'light');
  assert.equal(normalizeThemePreference(null), 'light');
  assert.equal(normalizeThemePreference('sepia'), 'light');
  assert.equal(normalizeThemePreference('dark'), 'dark');
  assert.equal(normalizeThemePreference('system'), 'system');
});

test('resolveTheme respects explicit light/dark and resolves system preference', () => {
  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.equal(resolveTheme('system', true), 'dark');
  assert.equal(resolveTheme('system', false), 'light');
});
