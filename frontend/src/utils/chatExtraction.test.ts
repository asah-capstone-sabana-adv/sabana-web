import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldShowChatFormatWarning } from './chatExtraction';

test('shows format warning when extraction has no items', () => {
  assert.equal(
    shouldShowChatFormatWarning({ hasExtracted: true, itemCount: 0 }),
    true
  );
});

test('does not show format warning before extraction', () => {
  assert.equal(
    shouldShowChatFormatWarning({ hasExtracted: false, itemCount: 0 }),
    false
  );
});

test('does not show format warning for manual fallback', () => {
  assert.equal(
    shouldShowChatFormatWarning({
      hasExtracted: true,
      manualFromFailure: true,
      itemCount: 0,
    }),
    false
  );
});

test('does not show format warning when at least one item was extracted', () => {
  assert.equal(
    shouldShowChatFormatWarning({ hasExtracted: true, itemCount: 1 }),
    false
  );
});
