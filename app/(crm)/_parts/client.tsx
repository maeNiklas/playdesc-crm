'use client';

import Link from 'next/link';
import { useOptimistic, useTransition } from 'react';
import { ActionForm } from '@/app/components/ActionForm';
import { useI18n } from '@/app/components/I18n';
import { addActivity, addTask, deleteActivity, deleteTask, toggleTask } from '../actions';
import { personName, today } from '@/lib/format';
import type { Member } from '@/lib/auth';
import type { Ref, Task } from '@/lib/queries';

function Hidden({ refs }: { refs: Ref }) {
  return <>
    {refs.company_id && <input type="hidden" name="company_id" value={refs.company_id} />}
    {refs.contact_id && <input type="hidden" name="contact_id" value={refs.contact_id} />}
    {refs.deal_id && <input type="hidden" name="deal_id" value={refs.deal_id} />}
  </>;
}

const TYPES = ['note', 'call', 'email', 'meeting', 'linkedin'] as const;

export function ActivityComposer({ refs }: { refs: Ref }) {
  const { t } = useI18n();
  return (
    <ActionForm action={addActivity} resetOnOk className="form composer" submit={t.activity.submit} pendingLabel={t.activity.submitting}>
      <Hidden refs={refs} />
      <div className="types" role="radiogroup" aria-label={t.activity.type}>
        {TYPES.map((v, i) => (
          <label key={v}><input type="radio" name="type" value={v} defaultChecked={i === 0} /><span>{t.activityType[v]}</span></label>
        ))}
      </div>
      <input name="subject" placeholder={t.activity.subject} aria-label={t.activity.subject} />
      <textarea name="body" placeholder={t.activity.bodyPlaceholder} aria-label={t.activity.description} />
      <label style={{ maxWidth: 240 }}>{t.activity.when}<input type="datetime-local" name="occurred_at" /></label>
    </ActionForm>
  );
}

export function TaskComposer({ refs, members, me }: { refs: Ref; members: Member[]; me: string }) {
  const { t } = useI18n();
  return (
    <ActionForm action={addTask} resetOnOk submit={t.task.add} pendingLabel={t.task.adding}>
      <Hidden refs={refs} />
      <input name="title" placeholder={t.task.placeholder} aria-label={t.task.task} required />
      <div className="row">
        <input type="date" name="due_date" aria-label={t.task.dueDate} />
        <select name="assignee_email" defaultValue={me} aria-label={t.task.assignee}>
          {members.map((m) => <option key={m.email} value={m.email}>{m.name ?? m.email}</option>)}
        </select>
      </div>
    </ActionForm>
  );
}

export function TaskList({ tasks, hide, showAssignee }: { tasks: Task[]; hide?: 'company' | 'contact' | 'deal'; showAssignee?: boolean }) {
  const { t, f } = useI18n();
  const [optimistic, setDone] = useOptimistic(tasks, (cur, { id, done }: { id: string; done: boolean }) =>
    cur.map((x) => (x.id === id ? { ...x, done_at: done ? new Date().toISOString() : null } : x)));
  const [, start] = useTransition();
  const now = today();
  if (!tasks.length) return <p className="muted small" style={{ margin: 0 }}>{t.task.none}</p>;
  return (
    <div>
      {optimistic.map((task) => (
        <div key={task.id} className={`task${task.done_at ? ' done' : ''}`}>
          <input type="checkbox" checked={!!task.done_at} aria-label={t.task.done(task.title)}
            onChange={(e) => { const done = e.target.checked; start(async () => { setDone({ id: task.id, done }); await toggleTask(task.id, done); }); }} />
          <div className="t-main">
            <div className="t-title">{task.title}</div>
            <div className="t-meta">
              {task.due_date && <span className={!task.done_at && task.due_date < now ? 'overdue' : ''}>{task.due_date === now ? t.common.today : f.date(task.due_date)}</span>}
              {showAssignee && task.assignee_email && <span>{task.assignee_email.split('@')[0]}</span>}
              {hide !== 'company' && task.companies && <Link href={`/companies/${task.companies.id}`}>{task.companies.name}</Link>}
              {hide !== 'contact' && task.contacts && <Link href={`/contacts/${task.contacts.id}`}>{personName(task.contacts)}</Link>}
              {hide !== 'deal' && task.deals && <Link href={`/deals/${task.deals.id}`}>{task.deals.name}</Link>}
            </div>
          </div>
          <button type="button" className="linkbtn" aria-label={t.task.deleteLabel}
            onClick={() => { if (confirm(t.task.confirmDelete)) start(() => deleteTask(task.id)); }}>{t.common.delete}</button>
        </div>
      ))}
    </div>
  );
}

export function DeleteActivity({ id }: { id: string }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  return (
    <button type="button" className="linkbtn" disabled={pending}
      onClick={() => { if (confirm(t.activity.confirmDelete)) start(() => deleteActivity(id)); }}>{t.common.delete}</button>
  );
}
