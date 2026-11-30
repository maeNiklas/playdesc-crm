import Link from 'next/link';
import { listMembers, requireMember } from '@/lib/auth';
import { tasksFor } from '@/lib/queries';
import { TaskComposer, TaskList } from '../_parts/client';

export const metadata = { title: 'Uppgifter' };

export default async function Tasks({ searchParams }: { searchParams: Promise<{ who?: string; show?: string }> }) {
  const sp = await searchParams;
  const [{ me }, members] = await Promise.all([requireMember(), listMembers()]);
  const who = sp.who === 'all' ? undefined : sp.who && sp.who !== 'me' ? sp.who : me.email;
  const done = sp.show === 'done';
  const tasks = (await tasksFor({ assignee: who, open: !done }, 500)).filter((t) => (done ? t.done_at : true));
  const link = (o: Record<string, string | undefined>) => '?' + new URLSearchParams(Object.entries({ who: sp.who, show: sp.show, ...o }).filter(([, v]) => v) as [string, string][]);

  return <>
    <div className="page-head">
      <div><h1>Uppgifter</h1><div className="muted sub">{tasks.length} {done ? 'klara' : 'öppna'}</div></div>
      <form className="row">
        <select name="who" defaultValue={sp.who ?? 'me'} aria-label="Ansvarig">
          <option value="me">Mina</option><option value="all">Alla</option>
          {members.filter((m) => m.email !== me.email).map((m) => <option key={m.email} value={m.email}>{m.name ?? m.email}</option>)}
        </select>
        {done && <input type="hidden" name="show" value="done" />}
        <button className="btn">Visa</button>
        <Link className="btn" href={link({ show: done ? undefined : 'done' })}>{done ? 'Visa öppna' : 'Visa klara'}</Link>
      </form>
    </div>
    <div className="cols">
      <section className="card"><TaskList tasks={tasks} showAssignee={who !== me.email} /></section>
      <section className="card"><h2>Ny uppgift</h2><TaskComposer refs={{}} members={members} me={me.email} /></section>
    </div>
  </>;
}
