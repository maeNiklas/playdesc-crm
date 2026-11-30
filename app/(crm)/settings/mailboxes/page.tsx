import { requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { MAIL_PROVIDERS, providerConfigured } from '@/lib/mail/providers';
import { MailboxRow, SyncAll } from './client';

export async function generateMetadata() { return { title: (await i18n()).t.mail.title }; }

type SP = Promise<{ connected?: string; error?: string }>;

export default async function Mailboxes({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [{ db, me }, { t, f }] = await Promise.all([requireMember(), i18n()]);
  const { data } = await db.from('mailboxes')
    .select('id, provider, address, sync_enabled, last_sync_at, last_error, synced_count, connected_at')
    .eq('user_email', me.email).order('connected_at');
  const boxes = data ?? [];
  const label = { google: t.mail.google, microsoft: t.mail.microsoft } as const;
  const errorText = sp.error === 'not_configured' ? t.mail.notConfigured : sp.error === 'state' ? t.mail.stateError : sp.error;

  return <>
    <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
      <p className="muted" style={{ margin: 0, flex: 1, minWidth: 240 }}>{t.mail.subtitle}</p>
      {boxes.length > 0 && <SyncAll />}
    </div>
    {sp.connected && <div className="notice ok" style={{ marginBottom: 12 }}>{t.mail.connected(sp.connected)}</div>}
    {errorText && <div className="notice err" style={{ marginBottom: 12 }}>{errorText}</div>}
    <div className="cols" style={{ marginTop: 0 }}>
      <div>
        <div className="tablewrap">
          <table className="list">
            <thead><tr><th>{t.mail.address}</th><th>{t.mail.provider}</th><th>{t.mail.lastSync}</th><th className="num">{t.mail.logged}</th><th>{t.mail.status}</th><th /></tr></thead>
            <tbody>
              {boxes.map((b) => (
                <MailboxRow key={b.id} id={b.id} address={b.address} provider={label[b.provider as 'google' | 'microsoft']}
                  lastSync={b.last_sync_at ? f.dateTime(b.last_sync_at) : '–'} count={b.synced_count} enabled={b.sync_enabled} error={b.last_error} />
              ))}
            </tbody>
          </table>
          {!boxes.length && <div className="empty">{t.mail.none}</div>}
        </div>
      </div>
      <section className="card">
        <h2>{t.mail.connect}</h2>
        <p className="muted small" style={{ marginTop: 0 }}>{t.mail.connectHelp}</p>
        <div className="form">
          {MAIL_PROVIDERS.map((p) => providerConfigured(p)
            ? <a key={p} className="btn" href={`/mailboxes/connect/${p}`} style={{ justifyContent: 'center', padding: '8px 12px' }}>{t.mail.connectWith(label[p])}</a>
            : <span key={p} className="muted small">{t.mail.providerMissing(label[p])}</span>)}
        </div>
        <p className="muted small">{t.mail.privacy}</p>
      </section>
    </div>
  </>;
}
