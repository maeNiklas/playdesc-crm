import { requireAdmin } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { ActionForm } from '@/app/components/ActionForm';
import { addMember } from '../../actions';
import { MemberRow } from './client';

export async function generateMetadata() { return { title: (await i18n()).t.settings.users }; }

export default async function Users() {
  const [{ db, me }, { t }] = await Promise.all([requireAdmin(), i18n()]);
  const { data: members } = await db.from('members').select('email, name, role').order('email');
  return (
    <section className="card">
      <h2>{t.settings.users}</h2>
      <p className="muted small">{t.settings.usersHelp}</p>
      <table className="list" style={{ marginBottom: 16 }}>
        <tbody>{(members ?? []).map((m) => <MemberRow key={m.email} m={m} self={m.email === me.email} />)}</tbody>
      </table>
      <h2>{t.settings.addUser}</h2>
      <ActionForm action={addMember} resetOnOk submit={t.settings.addUser} pendingLabel={t.task.adding}>
        <div className="fields">
          <label>{t.common.email}<input type="email" name="email" required /></label>
          <label>{t.common.name}<input name="name" /></label>
          <label>{t.settings.role}<select name="role" defaultValue="user"><option value="user">{t.settings.user}</option><option value="admin">{t.settings.admin}</option></select></label>
        </div>
      </ActionForm>
      <p className="muted small">{t.settings.addUserHelp}</p>
    </section>
  );
}
