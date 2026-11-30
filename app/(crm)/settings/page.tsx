import { requireAdmin } from '@/lib/auth';
import { stages as loadStages } from '@/lib/queries';
import { ActionForm } from '@/app/components/ActionForm';
import { addMember, saveStage } from '../actions';
import { MemberRow, StageDelete } from './client';

export const metadata = { title: 'Inställningar' };

const KIND = { open: 'Öppen', won: 'Vunnen', lost: 'Förlorad' } as const;

export default async function Settings() {
  const { db, me } = await requireAdmin();
  const [{ data: members }, stages] = await Promise.all([db.from('members').select('email, name, role').order('email'), loadStages()]);
  const nextPos = (stages.at(-1)?.position ?? 0) + 1;

  return <>
    <div className="page-head"><div><h1>Inställningar</h1></div></div>
    <div className="cols" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))' }}>
      <section className="card">
        <h2>Användare</h2>
        <p className="muted small">Bara personer i listan kan logga in. Administratörer kan ändra användare och pipeline-steg.</p>
        <table className="list" style={{ marginBottom: 16 }}>
          <tbody>{(members ?? []).map((m) => <MemberRow key={m.email} m={m} self={m.email === me.email} />)}</tbody>
        </table>
        <ActionForm action={addMember} resetOnOk submit="Lägg till användare" pendingLabel="Lägger till…">
          <div className="fields">
            <label>E-post<input type="email" name="email" required /></label>
            <label>Namn<input name="name" /></label>
            <label>Roll<select name="role" defaultValue="user"><option value="user">Användare</option><option value="admin">Administratör</option></select></label>
          </div>
        </ActionForm>
        <p className="muted small">Personen loggar in med Google eller Microsoft. Vill hen använda lösenord sätter du det i Supabase (Authentication → Users → Add user).</p>
      </section>
      <section className="card">
        <h2>Pipeline-steg</h2>
        <p className="muted small">Ordningen styrs av nummer. Sannolikheten används för viktad pipeline. Steg av typen Vunnen/Förlorad räknas som avslutade.</p>
        {stages.map((s) => (
          <div key={s.id} style={{ borderBottom: '1px solid var(--line)', padding: '8px 0' }}>
            <ActionForm action={saveStage} className="form" submit="Spara" extra={<StageDelete id={s.id} name={s.name} />}>
              <input type="hidden" name="id" value={s.id} />
              <div className="row">
                <input name="position" type="number" defaultValue={s.position} aria-label="Ordning" style={{ width: 64 }} />
                <input name="name" defaultValue={s.name} aria-label="Namn" required style={{ flex: 1, minWidth: 140 }} />
                <input name="probability" type="number" min={0} max={100} defaultValue={s.probability} aria-label="Sannolikhet i procent" style={{ width: 72 }} />
                <span className="muted small">%</span>
                <select name="kind" defaultValue={s.kind} aria-label="Typ">{Object.entries(KIND).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              </div>
            </ActionForm>
          </div>
        ))}
        <h2 style={{ marginTop: 16 }}>Nytt steg</h2>
        <ActionForm action={saveStage} resetOnOk submit="Lägg till steg">
          <div className="row">
            <input name="position" type="number" defaultValue={nextPos} aria-label="Ordning" style={{ width: 64 }} />
            <input name="name" placeholder="Namn" aria-label="Namn" required style={{ flex: 1, minWidth: 140 }} />
            <input name="probability" type="number" min={0} max={100} defaultValue={50} aria-label="Sannolikhet i procent" style={{ width: 72 }} />
            <span className="muted small">%</span>
            <select name="kind" defaultValue="open" aria-label="Typ">{Object.entries(KIND).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </div>
        </ActionForm>
      </section>
    </div>
  </>;
}
