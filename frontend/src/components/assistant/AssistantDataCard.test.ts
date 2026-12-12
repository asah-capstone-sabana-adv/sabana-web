import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AssistantDataCard } from './AssistantDataCard';
import type {
  AssistantDataCard as AssistantDataCardData,
  AssistantFunction,
} from '../../types/assistant';

const baseCard: Omit<AssistantDataCardData, 'function'> = {
  as_of: '2026-12-02T01:15:00Z',
  rows: [{ label: 'ORD-202612-0004', value: 'terlambat 3 hari', tone: 'danger' }],
  total_rows: 1,
  truncated: false,
};

test('renders briefing and daftar_anomali cards without crashing', () => {
  const briefingHtml = renderToStaticMarkup(
    createElement(AssistantDataCard, {
      card: { ...baseCard, function: 'briefing' },
    })
  );
  const anomalyHtml = renderToStaticMarkup(
    createElement(AssistantDataCard, {
      card: { ...baseCard, function: 'daftar_anomali' },
    })
  );

  assert.match(briefingHtml, /Briefing Pagi/);
  assert.match(anomalyHtml, /Anomali/);
});

test('falls back safely for an unknown assistant function', () => {
  const html = renderToStaticMarkup(
    createElement(AssistantDataCard, {
      card: {
        ...baseCard,
        function: 'future_function' as AssistantFunction,
      },
    })
  );

  assert.match(html, /Data Asisten/);
});
