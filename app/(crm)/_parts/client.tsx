'use client';

import Link from 'next/link';
import { useOptimistic, useTransition } from 'react';
import { ActionForm } from '@/app/components/ActionForm';
import { addActivity, addTask, deleteActivity, deleteTask, toggleTask } from '../actions';
import { date, personName, today } from '@/lib/format';
import type { Member } from '@/lib/auth';
import type { Ref, Task } from '@/lib/queries';

function Hidden({ refs }: { refs: Ref }) {
  return <>
    {refs.company_id && <input type="hidden" name="company_id" value={refs.company_id} />}
    {refs.contact_id && <input type="hidden" name="contact_id" value={refs.contact_id} />}
    {refs.deal_id && <input type="hidden" name="deal_id" value={refs.deal_id} />}
  </>;
}

export function ActivityComposer({ refs }: { refs: Ref }) {
  return (
    <ActionForm action={addActivity} resetOnOk className="form composer" submit="Logga" pendingLabel="Loggar…">
      <Hidden refs={refs} />
      <div className="types" role="radiogroup" aria-label="Typ">
        {[['note', 'Anteckning'], ['call', 'Samtal'], ['email', 'Mejl'], ['meeting', 'Möte']].map(([v, l], i) => (
          <label key={v}><input type="radio" name="type" value={v} defaultChecked={i === 0} /><span>{l}</span></label>
        ))}
      </div>
      <input name="subject" placeholder="Rubrik (valfritt)" aria-label="Rubrik" />
      <textarea name="body" placeholder="Vad hände? Vad kom ni fram till?" aria-label="Beskrivning" />
      <label style={{ maxWidth: 240 }}>När<input type="datetime-local" name="occurred_at" /></label>
    </ActionForm>
  );
}

export function TaskComposer({ refs, members, me }: { refs: Ref; members: Member[]; me: string }) {
  return (
    <ActionForm action={addTask} resetOnOk submit="Lägg till" pendingLabel="Lägger till…">
      <Hidden refs={refs} />
      <input name="title" placeholder="Ny uppgift, t.ex. Ring och följ upp offerten" aria-label="Uppgift" required />
      <div className="row">
        <input type="date" name="due_date" aria-label="Förfallodatum" />
        <select name="assignee_email" defaultValue={me} aria-label="Ansvarig">
          {members.map((m) => <option key={m.email} value={m.email}>{m.name ?? m.email}</option>)}
        </select>
      </div>
    </ActionForm>
  );
}

export function TaskList({ tasks, hide, showAssignee }: { tasks: Task[]; hide?: 'company' | 'contact' | 'deal'; showAssignee?: boolean }) {
  const [optimistic, setDone] = useOptimistic(tasks, (cur, { id, done }: { id: string; done: boolean }) =>
    cur.map((t) => (t.id === id ? { ...t, done_at: done ? new Date().toISOString() : null } : t)));
  const [, start] = useTransition();
  const now = today();
  if (!tasks.length) return <p className="muted small" style={{ margin: 0 }}>Inga uppgifter.</p>;
  return (
    <div>
      {optimistic.map((t) => (
        <div key={t.id} className={`task${t.done_at ? ' done' : ''}`}>
          <input type="checkbox" checked={!!t.done_at} aria-label={`Klar: ${t.title}`}
            onChange={(e) => { const done = e.target.checked; start(async () => { setDone({ id: t.id, done }); await toggleTask(t.id, done); }); }} />
          <div className="t-main">
            <div className="t-title">{t.title}</div>
            <div className="t-meta">
              {t.due_date && <span className={!t.done_at && t.due_date < now ? 'overdue' : ''}>{t.due_date === now ? 'Idag' : date(t.due_date)}</span>}
              {showAssignee && t.assignee_email && <span>{t.assignee_email.split('@')[0]}</span>}
              {hide !== 'company' && t.companies && <Link href={`/companies/${t.companies.id}`}>{t.companies.name}</Link>}
              {hide !== 'contact' && t.contacts && <Link href={`/contacts/${t.contacts.id}`}>{personName(t.contacts)}</Link>}
              {hide !== 'deal' && t.deals && <Link href={`/deals/${t.deals.id}`}>{t.deals.name}</Link>}
            </div>
          </div>
          <button type="button" className="linkbtn" aria-label="Ta bort uppgift"
            onClick={() => { if (confirm('Ta bort uppgiften?')) start(() => deleteTask(t.id)); }}>Ta bort</button>
        </div>
      ))}
    </div>
  );
}

export function DeleteActivity({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" className="linkbtn" disabled={pending}
      onClick={() => { if (confirm('Ta bort aktiviteten?')) start(() => deleteActivity(id)); }}>Ta bort</button>
  );
}
