import Link from 'next/link';
import { listMembers, requireMember } from '@/lib/auth';
import { activitiesFor, stages as loadStages, tasksFor } from '@/lib/queries';
import { today } from '@/lib/format';
import { after } from 'next/server';
import { i18n } from '@/lib/locale';
import { syncMailboxes } from '@/lib/mail/sync';
import { Timeline } from './_parts/Timeline';
import { TaskComposer, TaskList } from './_parts/client';

export const maxDuration = 60;

const HEAT = ['#e5484d', '#f59e0b', '#3b82f6'];

export async function generateMetadata() { return { title: (await i18n()).t.nav.home }; }

export default async function Overview() {
  const [{ db, me }, { t, f }] = await Promise.all([requireMember(), i18n()]);
  after(() => syncMailboxes({ userEmail: me.email, olderThanMin: 10, budgetMs: 25_000 }).then(() => undefined, () => undefined));
  const [members, stages, mine, recent] = await Promise.all([
    listMembers(), loadStages(), tasksFor({ open: true, assignee: me.email }), activitiesFor({}, 15),
  ]);
  const now = today();
  const monthStart = now.slice(0, 8) + '01';
  const in30 = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  const openIds = stages.filter((s) => s.kind === 'open').map((s) => s.id);
  const wonIds = stages.filter((s) => s.kind === 'won').map((s) => s.id);
  const prob = new Map(stages.map((s) => [s.id, s.probability]));
  const none = ['00000000-0000-0000-0000-000000000000'];
  const [{ data: open }, { data: won }] = await Promise.all([
    db.from('deals').select('id, name, amount, currency, close_date, stage_id, owner_email, companies(name)').in('stage_id', openIds.length ? openIds : none),
    db.from('deals').select('amount').in('stage_id', wonIds.length ? wonIds : none).gte('closed_at', monthStart),
  ]);
  const openDeals = (open ?? []) as any[];
  const pipeline = openDeals.reduce((a, d) => a + (Number(d.amount) || 0), 0);
  const weighted = openDeals.reduce((a, d) => a + (Number(d.amount) || 0) * (prob.get(d.stage_id) ?? 0) / 100, 0);
  const wonSum = (won ?? []).reduce((a, d) => a + (Number(d.amount) || 0), 0);
  const closing = openDeals.filter((d) => d.close_date && d.close_date <= in30).sort((a, b) => a.close_date.localeCompare(b.close_date));
  const due = mine.filter((t) => t.due_date && t.due_date <= now);
  const stageById = new Map(stages.map((s) => [s.id, s]));
  const top = [...openDeals].sort((a, b) => (Number(b.amount) || 0) * (prob.get(b.stage_id) ?? 0) - (Number(a.amount) || 0) * (prob.get(a.stage_id) ?? 0)).slice(0, 3);

  return <>
    <div className="page-head"><div><h1>{t.home.greeting(me.name?.split(' ')[0] ?? me.email.split('@')[0])}</h1><div className="muted sub">{f.date(new Date().toISOString())}</div></div></div>
    <section className="card ins">
      <div className="ins-head"><h2>{t.home.topDeals}</h2><span className="muted">{t.home.topDealsHint}</span></div>
      {!top.length ? <p className="muted small" style={{ margin: 0 }}>{t.home.noTopDeals}</p> : (
        <div className="opps">
          {top.map((d, i) => {
            const s = stageById.get(d.stage_id)!;
            return (
              <Link key={d.id} href={`/deals/${d.id}`} className="opp" style={{ ['--heat' as string]: HEAT[i] ?? HEAT[2] }}>
                <span className="rank">#{i + 1}</span>
                <span className="prob"><b>{s.probability}%</b><small>{s.name}</small></span>
                <div>
                  <div className="name">{d.name}</div>
                  <div className="why">{d.companies?.name ?? '–'} · {f.money(d.amount, d.currency)}</div>
                  <div className="foot">
                    <span className="chip c-open">{s.name}</span>
                    {d.close_date && <span className={d.close_date < now ? 'overdue' : 'muted'}>{f.date(d.close_date)}</span>}
                    {d.owner_email && <span className="muted">{d.owner_email.split('@')[0]}</span>}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
    <div className="kpis">
      <div className="kpi"><div className="l">{t.home.openPipeline}</div><div className="v">{f.money(pipeline)}</div><div className="l">{t.home.deals(openDeals.length)}</div></div>
      <div className="kpi"><div className="l">{t.home.weighted}</div><div className="v">{f.money(weighted)}</div><div className="l">{t.home.weightedHint}</div></div>
      <div className="kpi"><div className="l">{t.home.wonThisMonth}</div><div className="v">{f.money(wonSum)}</div><div className="l">{t.home.deals(won?.length ?? 0)}</div></div>
      <div className="kpi"><div className="l">{t.home.myDue}</div><div className="v">{due.length}</div><div className="l">{t.home.myDueHint}</div></div>
    </div>
    <div className="cols">
      <div>
        <section className="card">
          <h2>{t.home.closingSoon}</h2>
          {!closing.length ? <p className="muted small" style={{ margin: 0 }}>{t.home.closingNone}</p> : (
            <table className="list">
              <tbody>
                {closing.map((d) => (
                  <tr key={d.id}>
                    <td><Link className="name" href={`/deals/${d.id}`}>{d.name}</Link><div className="muted small">{d.companies?.name}</div></td>
                    <td className="num">{f.money(d.amount, d.currency)}</td>
                    <td className={d.close_date < now ? 'overdue' : ''}>{f.date(d.close_date)}</td>
                    <td className="muted">{d.owner_email?.split('@')[0]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        <section className="card">
          <h2>{t.home.recent}</h2>
          <Timeline items={recent} />
        </section>
      </div>
      <div>
        <section className="card">
          <h2>{t.home.myTasks}</h2>
          <TaskList tasks={mine} />
          <div style={{ marginTop: 12 }}><TaskComposer refs={{}} members={members} me={me.email} /></div>
          <p className="small" style={{ marginBottom: 0 }}><Link href="/tasks">{t.task.allTasks}</Link></p>
        </section>
      </div>
    </div>
  </>;
}
