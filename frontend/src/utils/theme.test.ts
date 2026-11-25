import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeStylePreset, normalizeThemePreference, resolveTheme } from './theme';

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

test('normalizeStylePreset defaults unknown values to cardy-light', () => {
  assert.equal(normalizeStylePreset(undefined), 'cardy-light');
  assert.equal(normalizeStylePreset(null), 'cardy-light');
  assert.equal(normalizeStylePreset('unknown'), 'cardy-light');
  assert.equal(normalizeStylePreset('hiking-dark'), 'hiking-dark');
  assert.equal(normalizeStylePreset('cardy-light'), 'cardy-light');
  assert.equal(normalizeStylePreset('forest-light'), 'forest-light');
});
