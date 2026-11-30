import { test } from 'node:test';
import assert from 'node:assert/strict';

test('encrypt/decrypt round-trip', async () => {
  process.env.ENCRYPTION_KEY = 'test-key';
  const { encrypt, decrypt } = await import('./crypto.ts');
  const blob = encrypt('pdk_secret_123');
  assert.notEqual(blob, 'pdk_secret_123');
  assert.equal(decrypt(blob), 'pdk_secret_123');
  assert.notEqual(encrypt('x'), encrypt('x'));
});
