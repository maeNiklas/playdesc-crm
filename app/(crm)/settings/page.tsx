import { requireAdmin } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { stages as loadStages } from '@/lib/queries';
import { ActionForm } from '@/app/components/ActionForm';
import { addMember, saveStage } from '../actions';
import { MemberRow, StageDelete } from './client';
import { getLinkup, type LinkupAccount } from '@/lib/linkup/client';
import { LinkupSettings } from './LinkupSettings';

export async function generateMetadata() { return { title: (await i18n()).t.settings.title }; }

const KINDS = ['open', 'won', 'lost'];

export default async function Settings() {
  const [{ db, me }, { t }] = await Promise.all([requireAdmin(), i18n()]);
  const [{ data: members }, stages] = await Promise.all([db.from('members').select('email, name, role').order('email'), loadStages()]);
  const nextPos = (stages.at(-1)?.position ?? 0) + 1;
  const l = await getLinkup().catch(() => null);
  let linkup = null as null | { hint: string | null; by: string | null; accountId: string | null; lastError: string | null; credits: number | null; accounts: LinkupAccount[]; error: string | null };
  if (l) {
    const [acc, cr] = await Promise.allSettled([l.listAccounts(), l.credits()]);
    linkup = {
      hint: l.hint, by: l.connectedBy, accountId: l.accountId, lastError: l.lastError,
      accounts: acc.status === 'fulfilled' ? acc.value : [], credits: cr.status === 'fulfilled' ? cr.value : null,
      error: acc.status === 'rejected' ? String((acc.reason as Error)?.message ?? acc.reason) : null,
    };
  }
  const kindSelect = (v: string) => (
    <select name="kind" defaultValue={v} aria-label={t.settings.kind}>{KINDS.map((k) => <option key={k} value={k}>{t.stageKind[k]}</option>)}</select>
  );

  return <>
    <div className="page-head"><div><h1>{t.settings.title}</h1></div></div>
    <div className="cols" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))' }}>
      <section className="card">
        <h2>{t.settings.users}</h2>
        <p className="muted small">{t.settings.usersHelp}</p>
        <table className="list" style={{ marginBottom: 16 }}>
          <tbody>{(members ?? []).map((m) => <MemberRow key={m.email} m={m} self={m.email === me.email} />)}</tbody>
        </table>
        <ActionForm action={addMember} resetOnOk submit={t.settings.addUser} pendingLabel={t.task.adding}>
          <div className="fields">
            <label>{t.common.email}<input type="email" name="email" required /></label>
            <label>{t.common.name}<input name="name" /></label>
            <label>{t.settings.role}<select name="role" defaultValue="user"><option value="user">{t.settings.user}</option><option value="admin">{t.settings.admin}</option></select></label>
          </div>
        </ActionForm>
        <p className="muted small">{t.settings.addUserHelp}</p>
      </section>
      <section className="card">
        <h2>{t.settings.stages}</h2>
        <p className="muted small">{t.settings.stagesHelp}</p>
        {stages.map((s) => (
          <div key={s.id} style={{ borderBottom: '1px solid var(--line)', padding: '8px 0' }}>
            <ActionForm action={saveStage} className="form" extra={<StageDelete id={s.id} name={s.name} />}>
              <input type="hidden" name="id" value={s.id} />
              <div className="row">
                <input name="position" type="number" defaultValue={s.position} aria-label={t.settings.order} style={{ width: 64 }} />
                <input name="name" defaultValue={s.name} aria-label={t.common.name} required style={{ flex: 1, minWidth: 140 }} />
                <input name="probability" type="number" min={0} max={100} defaultValue={s.probability} aria-label={t.settings.probabilityPct} style={{ width: 72 }} />
                <span className="muted small">%</span>
                {kindSelect(s.kind)}
              </div>
            </ActionForm>
          </div>
        ))}
        <h2 style={{ marginTop: 16 }}>{t.settings.newStage}</h2>
        <ActionForm action={saveStage} resetOnOk submit={t.settings.addStage}>
          <div className="row">
            <input name="position" type="number" defaultValue={nextPos} aria-label={t.settings.order} style={{ width: 64 }} />
            <input name="name" placeholder={t.common.name} aria-label={t.common.name} required style={{ flex: 1, minWidth: 140 }} />
            <input name="probability" type="number" min={0} max={100} defaultValue={50} aria-label={t.settings.probabilityPct} style={{ width: 72 }} />
            <span className="muted small">%</span>
            {kindSelect('open')}
          </div>
        </ActionForm>
      </section>
      <LinkupSettings connected={linkup} />
    </div>
  </>;
}
