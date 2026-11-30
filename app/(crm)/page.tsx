import Link from 'next/link';
import { listMembers, requireMember } from '@/lib/auth';
import { activitiesFor, stages as loadStages, tasksFor } from '@/lib/queries';
import { date, money, today } from '@/lib/format';
import { Timeline } from './_parts/Timeline';
import { TaskComposer, TaskList } from './_parts/client';

export const metadata = { title: 'Översikt' };

export default async function Overview() {
  const { db, me } = await requireMember();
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

  return <>
    <div className="page-head"><div><h1>Hej {me.name?.split(' ')[0] ?? me.email.split('@')[0]}</h1><div className="muted sub">{date(new Date().toISOString())}</div></div></div>
    <div className="kpis">
      <div className="kpi"><div className="l">Öppen pipeline</div><div className="v">{money(pipeline)}</div><div className="l">{openDeals.length} affärer</div></div>
      <div className="kpi"><div className="l">Viktad pipeline</div><div className="v">{money(weighted)}</div><div className="l">belopp × sannolikhet</div></div>
      <div className="kpi"><div className="l">Vunnet denna månad</div><div className="v">{money(wonSum)}</div><div className="l">{won?.length ?? 0} affärer</div></div>
      <div className="kpi"><div className="l">Mina uppgifter att göra</div><div className="v">{due.length}</div><div className="l">förfallna eller idag</div></div>
    </div>
    <div className="cols">
      <div>
        <section className="card">
          <h2>Affärer som ska avslutas inom 30 dagar</h2>
          {!closing.length ? <p className="muted small" style={{ margin: 0 }}>Inga öppna affärer med avslutsdatum de närmaste 30 dagarna.</p> : (
            <table className="list">
              <tbody>
                {closing.map((d) => (
                  <tr key={d.id}>
                    <td><Link className="name" href={`/deals/${d.id}`}>{d.name}</Link><div className="muted small">{d.companies?.name}</div></td>
                    <td className="num">{money(d.amount, d.currency)}</td>
                    <td className={d.close_date < now ? 'overdue' : ''}>{date(d.close_date)}</td>
                    <td className="muted">{d.owner_email?.split('@')[0]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        <section className="card">
          <h2>Senaste aktiviteter</h2>
          <Timeline items={recent} />
        </section>
      </div>
      <div>
        <section className="card">
          <h2>Mina uppgifter</h2>
          <TaskList tasks={mine} />
          <div style={{ marginTop: 12 }}><TaskComposer refs={{}} members={members} me={me.email} /></div>
          <p className="small" style={{ marginBottom: 0 }}><Link href="/tasks">Alla uppgifter →</Link></p>
        </section>
      </div>
    </div>
  </>;
}
