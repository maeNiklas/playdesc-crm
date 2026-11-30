'use client';

import { useTransition } from 'react';
import { deleteStage, removeMember, setMemberRole } from '../actions';

export function MemberRow({ m, self }: { m: { email: string; name: string | null; role: string }; self: boolean }) {
  const [pending, start] = useTransition();
  return (
    <tr>
      <td><div className="name">{m.name ?? m.email}</div>{m.name && <div className="muted small">{m.email}</div>}</td>
      <td>
        <select value={m.role} disabled={self || pending} aria-label={`Roll för ${m.email}`}
          onChange={(e) => start(() => setMemberRole(m.email, e.target.value as 'admin' | 'user'))}>
          <option value="user">Användare</option><option value="admin">Administratör</option>
        </select>
      </td>
      <td className="num">
        {self ? <span className="muted small">Du</span> : (
          <button type="button" className="linkbtn" disabled={pending}
            onClick={() => { if (confirm(`Ta bort ${m.email}? Personen kan inte logga in längre. Det hen skapat finns kvar.`)) start(() => removeMember(m.email)); }}>Ta bort</button>
        )}
      </td>
    </tr>
  );
}

export function StageDelete({ id, name }: { id: string; name: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" className="linkbtn" disabled={pending}
      onClick={() => { if (confirm(`Ta bort steget ${name}?`)) start(async () => { const r = await deleteStage(id); if (r?.error) alert(r.error); }); }}>Ta bort</button>
  );
}
