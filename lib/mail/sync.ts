import 'server-only';
import { createAdminClient } from '../supabase/admin';
import { matchMessage, stripQuoted, type ContactRef } from './parse';
import { listMessages, type MailboxRow } from './providers';

const BACKFILL_DAYS = Number(process.env.MAIL_SYNC_BACKFILL_DAYS) || 30;
const CAP_PER_RUN = 300;
const OVERLAP_MS = 60 * 60 * 1000;

const COLS = 'id, user_email, provider, address, refresh_token_enc, access_token_enc, access_expires_at, synced_until, synced_count';

/** Alla kontakters e-post → kontakt (gemener). */
async function contactIndex() {
  const db = createAdminClient();
  const map = new Map<string, ContactRef>();
  for (let from = 0; ; from += 1000) {
    const { data } = await db.from('contacts').select('id, email, company_id').not('email', 'is', null).range(from, from + 999);
    for (const c of data ?? []) if (c.email) map.set(c.email.toLowerCase(), { id: c.id, company_id: c.company_id });
    if (!data || data.length < 1000) break;
  }
  return map;
}

/** Egna adresser: alla användare och alla kopplade mejlkorgar. Mejl mellan kollegor loggas inte. */
async function ownAddresses() {
  const db = createAdminClient();
  const [{ data: m }, { data: b }] = await Promise.all([db.from('members').select('email'), db.from('mailboxes').select('address')]);
  return new Set([...(m ?? []).map((x) => x.email), ...(b ?? []).map((x) => x.address)].map((x) => x.toLowerCase()));
}

export type SyncResult = { address: string; scanned: number; logged: number; error?: string };

async function syncOne(m: MailboxRow, contacts: Map<string, ContactRef>, own: Set<string>, deadline: number): Promise<SyncResult> {
  const db = createAdminClient();
  const since = m.synced_until ? new Date(new Date(m.synced_until).getTime() - OVERLAP_MS) : new Date(Date.now() - BACKFILL_DAYS * 864e5);
  try {
    const { messages, body } = await listMessages(m, since, CAP_PER_RUN);
    let logged = 0;
    let until = m.synced_until ? new Date(m.synced_until) : since;
    for (const msg of messages) {
      if (Date.now() > deadline) break;
      const hit = matchMessage(msg, contacts, own);
      if (hit) {
        const text = stripQuoted(await body(msg).catch(() => msg.body));
        const { data } = await db.from('activities').upsert({
          type: 'email', subject: msg.subject, body: text || null, occurred_at: msg.date,
          contact_id: hit.contact.id, company_id: hit.contact.company_id, author_email: m.user_email,
          external_id: msg.messageId ?? `${m.provider}:${msg.providerId}`, mailbox_id: m.id, direction: hit.direction,
        }, { onConflict: 'external_id', ignoreDuplicates: true }).select('id');
        logged += data?.length ?? 0;
      }
      const d = new Date(msg.date);
      if (d > until) until = d;
    }
    await db.from('mailboxes').update({
      synced_until: until.toISOString(), last_sync_at: new Date().toISOString(), last_error: null, synced_count: m.synced_count + logged,
    }).eq('id', m.id);
    return { address: m.address, scanned: messages.length, logged };
  } catch (e) {
    const error = String((e as Error)?.message ?? e).slice(0, 300);
    await db.from('mailboxes').update({ last_sync_at: new Date().toISOString(), last_error: error }).eq('id', m.id);
    return { address: m.address, scanned: 0, logged: 0, error };
  }
}

/** Synkar mejlkorgar. `userEmail` begränsar till en användare, `mailboxId` till en korg, `olderThanMin` hoppar över nyss synkade. */
export async function syncMailboxes(opts: { userEmail?: string; mailboxId?: string; olderThanMin?: number; budgetMs?: number } = {}) {
  const db = createAdminClient();
  let q = db.from('mailboxes').select(COLS).eq('sync_enabled', true);
  if (opts.userEmail) q = q.eq('user_email', opts.userEmail);
  if (opts.mailboxId) q = q.eq('id', opts.mailboxId);
  if (opts.olderThanMin) q = q.or(`last_sync_at.is.null,last_sync_at.lt."${new Date(Date.now() - opts.olderThanMin * 60_000).toISOString()}"`);
  const { data } = await q.order('last_sync_at', { ascending: true, nullsFirst: true });
  const boxes = (data ?? []) as MailboxRow[];
  if (!boxes.length) return [];
  const [contacts, own] = await Promise.all([contactIndex(), ownAddresses()]);
  const deadline = Date.now() + (opts.budgetMs ?? 45_000);
  const results: SyncResult[] = [];
  for (const m of boxes) {
    if (Date.now() > deadline) break;
    results.push(await syncOne(m, contacts, own, deadline));
  }
  return results;
}
