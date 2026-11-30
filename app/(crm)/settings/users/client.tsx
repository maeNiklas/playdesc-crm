'use client';

import { useTransition } from 'react';
import { useI18n } from '@/app/components/I18n';
import { deleteStage, removeMember, setMemberRole } from '../../actions';

export function MemberRow({ m, self }: { m: { email: string; name: string | null; role: string }; self: boolean }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  return (
    <tr>
      <td><div className="name">{m.name ?? m.email}</div>{m.name && <div className="muted small">{m.email}</div>}</td>
      <td>
        <select value={m.role} disabled={self || pending} aria-label={t.settings.roleFor(m.email)}
          onChange={(e) => start(() => setMemberRole(m.email, e.target.value as 'admin' | 'user'))}>
          <option value="user">{t.settings.user}</option><option value="admin">{t.settings.admin}</option>
        </select>
      </td>
      <td className="num">
        {self ? <span className="muted small">{t.common.you}</span> : (
          <button type="button" className="linkbtn" disabled={pending}
            onClick={() => { if (confirm(t.settings.confirmRemove(m.email))) start(() => removeMember(m.email)); }}>{t.common.delete}</button>
        )}
      </td>
    </tr>
  );
}

export function StageDelete({ id, name }: { id: string; name: string }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  return (
    <button type="button" className="linkbtn" disabled={pending}
      onClick={() => { if (confirm(t.settings.confirmDeleteStage(name))) start(async () => { const r = await deleteStage(id); if (r?.error) alert(r.error); }); }}>{t.common.delete}</button>
  );
}
