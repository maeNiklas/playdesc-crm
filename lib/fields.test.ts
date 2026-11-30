import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fieldKey, parseCustom, parseValue, type CustomField } from './fields.ts';

test('fieldKey makes safe keys', () => {
  assert.equal(fieldKey('Antal kontor (SE)'), 'antal_kontor_se');
  assert.equal(fieldKey('Åtagande'), 'atagande');
  assert.equal(fieldKey('2025 mål'), 'f_2025_mal');
  assert.equal(fieldKey('Email'), 'email_custom');
});

test('parseValue per type', () => {
  assert.deepEqual(parseValue('number', '1 250,5'), { value: 1250.5 });
  assert.deepEqual(parseValue('number', 'abc'), { error: true });
  assert.deepEqual(parseValue('date', '2026-3-7'), { value: '2026-03-07' });
  assert.deepEqual(parseValue('boolean', 'Ja'), { value: true });
  assert.deepEqual(parseValue('boolean', 'nej'), { value: false });
  assert.deepEqual(parseValue('select', 'gold', ['Silver', 'Gold']), { value: 'Gold' });
  assert.deepEqual(parseValue('select', 'bronze', ['Silver', 'Gold']), { error: true });
  assert.deepEqual(parseValue('url', 'acme.se/om'), { value: 'https://acme.se/om' });
  assert.deepEqual(parseValue('text', '  '), { value: null });
});

test('parseCustom collects invalid labels', () => {
  const f = (key: string, type: CustomField['type'], options: string[] = []): CustomField => ({ id: key, object: 'companies', key, label: key.toUpperCase(), type, options, position: 0 });
  const r = parseCustom([f('size', 'number'), f('tier', 'select', ['A', 'B'])], (k) => ({ size: '12', tier: 'C' } as Record<string, string>)[k]);
  assert.deepEqual(r, { values: { size: 12 }, invalid: ['TIER'] });
});
