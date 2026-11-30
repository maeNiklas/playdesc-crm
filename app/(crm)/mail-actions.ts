'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { syncMailboxes } from '@/lib/mail/sync';

const uuid = z.string().uuid();

/** Bara ägaren (eller en admin) får ändra en mejlkorg. */
async function ownBox(id: string) {
  const { db, me } = await requireMember();
  const { data } = await db.from('mailboxes').select('id, user_email').eq('id', uuid.parse(id)).maybeSingle();
  if (!data || (data.user_email !== me.email && me.role !== 'admin')) throw new Error('not allowed');
  return { db, box: data };
}

export async function syncNow(id?: string): Promise<{ ok?: string; error?: string }> {
  const { me } = await requireMember();
  const { t } = await i18n();
  if (id) await ownBox(id);
  const results = await syncMailboxes(id ? { mailboxId: id } : { userEmail: me.email });
  revalidatePath('/settings/mailboxes'); revalidatePath('/');
  const failed = results.filter((r) => r.error);
  if (failed.length) return { error: failed.map((r) => `${r.address}: ${r.error}`).join(' · ') };
  return { ok: t.mail.synced(results.reduce((a, r) => a + r.scanned, 0), results.reduce((a, r) => a + r.logged, 0)) };
}

export async function setSyncEnabled(id: string, enabled: boolean) {
  const { db, box } = await ownBox(id);
  await db.from('mailboxes').update({ sync_enabled: enabled }).eq('id', box.id);
  revalidatePath('/settings/mailboxes');
}

export async function disconnectMailbox(id: string) {
  const { db, box } = await ownBox(id);
  await db.from('mailboxes').delete().eq('id', box.id);
  revalidatePath('/settings/mailboxes');
}
