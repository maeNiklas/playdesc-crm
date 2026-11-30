import 'server-only';
import { decrypt } from '../crypto';
import { createAdminClient } from '../supabase/admin';
import { AREAS, type Area } from './catalog';

// LinkupAPI v2. Auth: header x-api-key. LinkedIn-anrop går via ett anslutet konto (account_id).
const BASE = 'https://api.linkupapi.com/v2';

function paths(): Record<string, string> {
  const base = Object.fromEntries(AREAS.map((a) => [a.area, a.path]));
  try { return { ...base, ...JSON.parse(process.env.LINKUPAPI_PATHS ?? '{}') }; } catch { return base; }
}

export type LinkupAccount = { id: string; name: string; platform: string; status: string | null };

export class LinkupError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export function linkupClient(apiKey: string) {
  async function request(method: 'GET' | 'POST', path: string, body?: unknown) {
    const res = await fetch(BASE + path, {
      method, headers: { 'x-api-key': apiKey, 'content-type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined, cache: 'no-store',
    });
    const text = await res.text();
    let json: any = null;
    try { json = text ? JSON.parse(text) : null; } catch { /* inte JSON */ }
    if (!res.ok || json?.success === false || json?.status === 'error') {
      const msg = json?.message ?? json?.error?.message ?? json?.error ?? json?.detail ?? text.slice(0, 300);
      throw new LinkupError(res.status, `LinkupAPI ${res.status} (${method} ${path}): ${typeof msg === 'string' ? msg : JSON.stringify(msg).slice(0, 300)}`);
    }
    return json?.data ?? json ?? {};
  }

  return {
    request,
    /** Kör en action i ett område. Tomma värden filtreras bort. */
    async run(area: Area, action: string, params: Record<string, unknown> = {}, accountId?: string | null) {
      const def = AREAS.find((a) => a.area === area);
      if (!def) throw new Error(`Unknown LinkupAPI area: ${area}`);
      if (def.account && !accountId) throw new Error('Choose a connected LinkedIn/WhatsApp/email account first (Settings → LinkupAPI).');
      const clean = Object.fromEntries(Object.entries(params).filter(([, v]) =>
        v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)));
      const body = def.account ? { account_id: accountId, action, params: clean } : { action, params: clean };
      return request('POST', paths()[area] ?? def.path, body);
    },
    async listAccounts(): Promise<LinkupAccount[]> {
      const d = await request('GET', '/accounts?limit=100&offset=0');
      const items: any[] = d.items ?? d.accounts ?? (Array.isArray(d) ? d : []);
      return items.map((a) => ({
        id: String(a.account_id ?? a.id ?? ''),
        name: String(a.name ?? a.full_name ?? a.email ?? a.mailbox ?? a.username ?? a.phone_number ?? a.account_id ?? a.id ?? ''),
        platform: String(a.platform ?? a.type ?? 'linkedin'),
        status: a.status ? String(a.status) : null,
      })).filter((a) => a.id);
    },
    /** Kreditsaldo. Sökvägen kan skrivas över med LINKUPAPI_PATHS {"credits": "..."}. */
    async credits(): Promise<number | null> {
      const d = await request('GET', paths().credits ?? '/credits');
      const v = d.credits ?? d.balance ?? d.remaining ?? d.credit_balance;
      return typeof v === 'number' ? v : Number.isFinite(Number(v)) ? Number(v) : null;
    },
  };
}

export type LinkupConfig = { accountId?: string | null };

/** Sparad LinkupAPI-koppling, eller null om ingen nyckel är inlagd. */
export async function getLinkup() {
  const db = createAdminClient();
  const { data } = await db.from('integrations').select('secret_enc, secret_hint, config, last_error, connected_by, updated_at').eq('provider', 'linkupapi').maybeSingle();
  if (!data) return null;
  const config = (data.config ?? {}) as LinkupConfig;
  const client = linkupClient(decrypt(data.secret_enc));
  const mark = (last_error: string | null) =>
    db.from('integrations').update({ last_error, updated_at: new Date().toISOString() }).eq('provider', 'linkupapi');
  return {
    ...client,
    accountId: config.accountId ?? null,
    hint: data.secret_hint as string | null,
    lastError: data.last_error as string | null,
    connectedBy: data.connected_by as string | null,
    /** Kör och kom ihåg senaste fel/lyckat anrop. */
    async call(area: Area, action: string, params: Record<string, unknown> = {}, accountId?: string | null) {
      try {
        const r = await client.run(area, action, params, accountId ?? config.accountId ?? null);
        if (data.last_error) await mark(null);
        return r;
      } catch (e) {
        await mark(String((e as Error).message).slice(0, 300));
        throw e;
      }
    },
  };
}
