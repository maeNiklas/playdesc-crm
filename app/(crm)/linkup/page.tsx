import Link from 'next/link';
import { requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { getLinkup, type LinkupAccount } from '@/lib/linkup/client';
import { Explorer } from './Explorer';

export async function generateMetadata() { return { title: (await i18n()).t.linkup.title }; }

export default async function LinkupPage() {
  const [{ me }, { t }, l] = await Promise.all([requireMember(), i18n(), getLinkup()]);
  let accounts: LinkupAccount[] = [];
  let error: string | null = null;
  if (l) { try { accounts = await l.listAccounts(); } catch (e) { error = String((e as Error).message); } }
  return <>
    <div className="page-head"><div><h1>{t.linkup.title}</h1><div className="muted sub">{t.linkup.subtitle}</div></div></div>
    {!l ? (
      <div className="card">
        <p style={{ marginTop: 0 }}>{t.linkup.notConnected}</p>
        {me.role === 'admin' && <Link className="btn-primary" href="/settings">{t.nav.settings}</Link>}
      </div>
    ) : <>
      {error && <div className="notice err" style={{ marginBottom: 12 }}>{error}</div>}
      <Explorer accounts={accounts} defaultAccount={l.accountId} />
    </>}
  </>;
}
