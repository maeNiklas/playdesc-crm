import { requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { getLinkup, type LinkupAccount } from '@/lib/linkup/client';
import { Explorer } from './Explorer';
import { LinkupSettings } from './LinkupSettings';

export async function generateMetadata() { return { title: (await i18n()).t.linkup.title }; }

/** LinkupAPI: kopplingen (admin) och utforskaren som kör alla funktioner. */
export default async function LinkupPage() {
  const [{ me }, { t }, l] = await Promise.all([requireMember(), i18n(), getLinkup().catch(() => null)]);
  let accounts: LinkupAccount[] = [];
  let credits: number | null = null;
  let error: string | null = null;
  if (l) {
    const [acc, cr] = await Promise.allSettled([l.listAccounts(), l.credits()]);
    if (acc.status === 'fulfilled') accounts = acc.value; else error = String((acc.reason as Error)?.message ?? acc.reason);
    if (cr.status === 'fulfilled') credits = cr.value;
  }
  const admin = me.role === 'admin';
  return <>
    <p className="muted" style={{ marginTop: 0 }}>{t.linkup.subtitle}</p>
    {admin && <LinkupSettings connected={l ? { hint: l.hint, by: l.connectedBy, accountId: l.accountId, lastError: l.lastError, credits, accounts, error } : null} />}
    {!l ? (!admin && <div className="card"><p style={{ margin: 0 }}>{t.linkup.notConnected}</p></div>) : <>
      {!admin && error && <div className="notice err" style={{ marginBottom: 12 }}>{error}</div>}
      <div style={{ marginTop: 16 }}><Explorer accounts={accounts} defaultAccount={l.accountId} /></div>
    </>}
  </>;
}
