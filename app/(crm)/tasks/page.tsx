import Link from 'next/link';
import { listMembers, requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { tasksFor } from '@/lib/queries';
import { TaskComposer, TaskList } from '../_parts/client';

export async function generateMetadata() { return { title: (await i18n()).t.task.title }; }

export default async function Tasks({ searchParams }: { searchParams: Promise<{ who?: string; show?: string }> }) {
  const sp = await searchParams;
  const [{ me }, members, { t }] = await Promise.all([requireMember(), listMembers(), i18n()]);
  const who = sp.who === 'all' ? undefined : sp.who && sp.who !== 'me' ? sp.who : me.email;
  const done = sp.show === 'done';
  const tasks = (await tasksFor({ assignee: who, open: !done }, 500)).filter((x) => (done ? x.done_at : true));
  const link = (o: Record<string, string | undefined>) => '?' + new URLSearchParams(Object.entries({ who: sp.who, show: sp.show, ...o }).filter(([, v]) => v) as [string, string][]);

  return <>
    <div className="page-head">
      <div><h1>{t.task.title}</h1><div className="muted sub">{done ? t.task.countDone(tasks.length) : t.task.countOpen(tasks.length)}</div></div>
      <form className="row">
        <select name="who" defaultValue={sp.who ?? 'me'} aria-label={t.task.assignee}>
          <option value="me">{t.common.mine}</option><option value="all">{t.task.all}</option>
          {members.filter((m) => m.email !== me.email).map((m) => <option key={m.email} value={m.email}>{m.name ?? m.email}</option>)}
        </select>
        {done && <input type="hidden" name="show" value="done" />}
        <button className="btn">{t.common.view}</button>
        <Link className="btn" href={link({ show: done ? undefined : 'done' })}>{done ? t.task.showOpen : t.task.showDone}</Link>
      </form>
    </div>
    <div className="cols">
      <section className="card"><TaskList tasks={tasks} showAssignee={who !== me.email} /></section>
      <section className="card"><h2>{t.task.newTask}</h2><TaskComposer refs={{}} members={members} me={me.email} /></section>
    </div>
  </>;
}
