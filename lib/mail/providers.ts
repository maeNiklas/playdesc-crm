import 'server-only';
import { decrypt, encrypt } from '../crypto';
import { createAdminClient } from '../supabase/admin';
import { addresses, type MailMessage } from './parse';

// Gmail och Microsoft 365 via OAuth. Bara läsbehörighet: CRM:et läser mejl för att logga dem på kontakter.
export type MailProvider = 'google' | 'microsoft';
export const MAIL_PROVIDERS: MailProvider[] = ['google', 'microsoft'];
export const isMailProvider = (p: string): p is MailProvider => p === 'google' || p === 'microsoft';

const cfg = {
  google: () => ({
    clientId: process.env.GOOGLE_OAUTH_CLIENT_ID, clientSecret: process.env.GOOGLE_OAUTH_CLIENT_SECRET,
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth', tokenUrl: 'https://oauth2.googleapis.com/token',
    scope: 'openid email https://www.googleapis.com/auth/gmail.readonly',
  }),
  microsoft: () => {
    const tenant = process.env.MICROSOFT_OAUTH_TENANT || 'common';
    return {
      clientId: process.env.MICROSOFT_OAUTH_CLIENT_ID, clientSecret: process.env.MICROSOFT_OAUTH_CLIENT_SECRET,
      authUrl: `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/authorize`,
      tokenUrl: `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`,
      scope: 'openid email offline_access User.Read Mail.Read',
    };
  },
};

export const providerConfigured = (p: MailProvider) => { const c = cfg[p](); return Boolean(c.clientId && c.clientSecret); };

export function authorizeUrl(p: MailProvider, redirectUri: string, state: string) {
  const c = cfg[p]();
  const q = new URLSearchParams({ client_id: c.clientId!, redirect_uri: redirectUri, response_type: 'code', scope: c.scope, state });
  if (p === 'google') { q.set('access_type', 'offline'); q.set('prompt', 'consent select_account'); q.set('include_granted_scopes', 'true'); }
  if (p === 'microsoft') q.set('prompt', 'select_account');
  return `${c.authUrl}?${q}`;
}

async function tokenRequest(p: MailProvider, body: Record<string, string>) {
  const c = cfg[p]();
  const r = await fetch(c.tokenUrl, {
    method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: c.clientId!, client_secret: c.clientSecret!, ...body }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error_description || d.error || `Token request failed (${r.status})`);
  return d as { access_token: string; refresh_token?: string; expires_in: number; id_token?: string };
}

function emailFromIdToken(idToken?: string) {
  if (!idToken) return null;
  try {
    const payload = JSON.parse(Buffer.from(idToken.split('.')[1]!, 'base64url').toString('utf8'));
    return (payload.email || payload.preferred_username || payload.upn || null) as string | null;
  } catch { return null; }
}

/** Byter OAuth-koden mot token och kopplar mejlkorgen till användaren. Returnerar adressen. */
export async function connectMailbox(p: MailProvider, userEmail: string, code: string, redirectUri: string) {
  const t = await tokenRequest(p, { grant_type: 'authorization_code', code, redirect_uri: redirectUri });
  if (!t.refresh_token) throw new Error('No refresh token was returned. Remove playdesc CRM from your account’s app permissions and connect again.');
  let address = emailFromIdToken(t.id_token);
  if (!address && p === 'microsoft') {
    const me = await fetch('https://graph.microsoft.com/v1.0/me', { headers: { Authorization: `Bearer ${t.access_token}` } }).then((r) => r.json()).catch(() => ({}));
    address = me.mail || me.userPrincipalName || null;
  }
  if (!address) throw new Error('Could not read the email address of the connected account.');
  address = address.toLowerCase();
  const db = createAdminClient();
  const { data: other } = await db.from('mailboxes').select('user_email').eq('address', address).maybeSingle();
  if (other && other.user_email !== userEmail) throw new Error(`${address} is already connected by another user.`);
  const { error } = await db.from('mailboxes').upsert({
    user_email: userEmail, provider: p, address,
    refresh_token_enc: encrypt(t.refresh_token), access_token_enc: encrypt(t.access_token),
    access_expires_at: new Date(Date.now() + (t.expires_in - 60) * 1000).toISOString(),
    connected_at: new Date().toISOString(), last_error: null, sync_enabled: true,
  }, { onConflict: 'address' });
  if (error) throw new Error(error.message);
  return address;
}

export type MailboxRow = {
  id: string; user_email: string; provider: MailProvider; address: string; refresh_token_enc: string;
  access_token_enc: string | null; access_expires_at: string | null; synced_until: string | null; synced_count: number;
};

/** Giltig access-token, förnyas vid behov. */
export async function accessToken(m: MailboxRow) {
  if (m.access_token_enc && m.access_expires_at && new Date(m.access_expires_at).getTime() > Date.now() + 30_000) return decrypt(m.access_token_enc);
  const t = await tokenRequest(m.provider, { grant_type: 'refresh_token', refresh_token: decrypt(m.refresh_token_enc) });
  const patch: Record<string, string> = {
    access_token_enc: encrypt(t.access_token), access_expires_at: new Date(Date.now() + (t.expires_in - 60) * 1000).toISOString(),
  };
  if (t.refresh_token) patch.refresh_token_enc = encrypt(t.refresh_token);
  await createAdminClient().from('mailboxes').update(patch).eq('id', m.id);
  return t.access_token;
}

async function getJson(url: string, token: string, headers: Record<string, string> = {}) {
  const r = await fetch(url, { headers: { Authorization: `Bearer ${token}`, ...headers }, cache: 'no-store' });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d?.error?.message || d?.error_description || `${r.status} ${url.split('?')[0]}`);
  return d;
}

/* ---------------- Gmail ---------------- */

const header = (hs: any[], name: string) => hs?.find((h) => String(h.name).toLowerCase() === name)?.value ?? null;

function gmailText(part: any): string | null {
  if (!part) return null;
  if (part.mimeType === 'text/plain' && part.body?.data) return Buffer.from(part.body.data, 'base64url').toString('utf8');
  for (const p of part.parts ?? []) { const t = gmailText(p); if (t) return t; }
  if (part.mimeType === 'text/html' && part.body?.data) {
    return Buffer.from(part.body.data, 'base64url').toString('utf8').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
  }
  return null;
}

const GMAIL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages';

/** Gmail-meddelanden sedan `since`, äldst först. Hämtar bara rubriker; texten hämtas med gmailBody för de som matchar. */
async function gmailList(token: string, since: Date, cap: number): Promise<MailMessage[]> {
  const ids: string[] = [];
  let pageToken = '';
  const q = `after:${Math.floor(since.getTime() / 1000)} -in:spam -in:trash -in:chats`;
  do {
    const d = await getJson(`${GMAIL}?${new URLSearchParams({ q, maxResults: '500', ...(pageToken ? { pageToken } : {}) })}`, token);
    for (const m of d.messages ?? []) ids.push(m.id);
    pageToken = d.nextPageToken ?? '';
  } while (pageToken && ids.length < 5000);
  const oldestFirst = ids.reverse().slice(0, cap);
  const out: MailMessage[] = [];
  for (let i = 0; i < oldestFirst.length; i += 20) {
    const batch = await Promise.all(oldestFirst.slice(i, i + 20).map((id) =>
      getJson(`${GMAIL}/${id}?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Cc&metadataHeaders=Subject&metadataHeaders=Message-ID`, token)));
    for (const m of batch) {
      const hs = m.payload?.headers ?? [];
      out.push({
        providerId: m.id, messageId: header(hs, 'message-id'),
        from: addresses(header(hs, 'from')), to: addresses(header(hs, 'to')), cc: addresses(header(hs, 'cc')),
        subject: header(hs, 'subject'), date: new Date(Number(m.internalDate)).toISOString(), body: m.snippet ?? null,
      });
    }
  }
  return out;
}

async function gmailBody(token: string, id: string) {
  const m = await getJson(`${GMAIL}/${id}?format=full`, token);
  return gmailText(m.payload) ?? m.snippet ?? null;
}

/* ---------------- Microsoft 365 ---------------- */

async function graphList(token: string, since: Date, cap: number): Promise<MailMessage[]> {
  const out: MailMessage[] = [];
  let url: string | null = `https://graph.microsoft.com/v1.0/me/messages?${new URLSearchParams({
    $select: 'subject,from,toRecipients,ccRecipients,receivedDateTime,internetMessageId,body,isDraft',
    $filter: `receivedDateTime ge ${since.toISOString()}`, $orderby: 'receivedDateTime asc', $top: '50',
  })}`;
  while (url && out.length < cap) {
    const d: any = await getJson(url, token, { Prefer: 'outlook.body-content-type="text"' });
    for (const m of d.value ?? []) {
      if (m.isDraft) continue;
      const list = (rs: any[]) => (rs ?? []).map((r) => String(r.emailAddress?.address ?? '').toLowerCase()).filter(Boolean);
      out.push({
        providerId: m.id, messageId: m.internetMessageId ?? null,
        from: list(m.from ? [m.from] : []), to: list(m.toRecipients), cc: list(m.ccRecipients),
        subject: m.subject ?? null, date: m.receivedDateTime, body: m.body?.content ?? null,
      });
    }
    url = d['@odata.nextLink'] ?? null;
  }
  return out.slice(0, cap);
}

/** Mejl sedan `since` (äldst först, max `cap`) och en funktion som hämtar hela texten för ett mejl. */
export async function listMessages(m: MailboxRow, since: Date, cap: number) {
  const token = await accessToken(m);
  if (m.provider === 'google') return { messages: await gmailList(token, since, cap), body: (x: MailMessage) => gmailBody(token, x.providerId) };
  return { messages: await graphList(token, since, cap), body: async (x: MailMessage) => x.body };
}
