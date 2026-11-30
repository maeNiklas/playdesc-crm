import 'server-only';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

// Nyckeln tas från ENCRYPTION_KEY, annars från service role-nyckeln (som bara finns på servern).
function key() {
  const k = process.env.ENCRYPTION_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY
    ?? process.env.PLAYDESCCRM_SUPABASE_SERVICE_ROLE_KEY ?? process.env.PLAYDESCCRM_SUPABASE_SECRET_KEY;
  if (!k) throw new Error('No encryption key on the server (set ENCRYPTION_KEY).');
  return createHash('sha256').update('playdesc-crm:' + k).digest();
}

export function encrypt(plain: string) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64');
}

export function decrypt(blob: string) {
  const b = Buffer.from(blob, 'base64');
  const d = createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
}

export const hint = (secret: string) => (secret.length > 8 ? `…${secret.slice(-4)}` : '…');
