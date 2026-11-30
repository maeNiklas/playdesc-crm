import Link from 'next/link';
import { listMembers, requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { stages as loadStages } from '@/lib/queries';
import { Board, type BoardDeal } from './Board';

export async function generateMetadata() { return { title: (await i18n()).t.deal.title }; }

const CLOSED_DAYS = 90;

export default async function Deals({ searchParams }: { searchParams: Promise<{ owner?: string; view?: string }> }) {
  const sp = await searchParams;
  const [{ db, me }, members, stages, { t, f }] = await Promise.all([requireMember(), listMembers(), loadStages(), i18n()]);
  const since = new Date(Date.now() - CLOSED_DAYS * 864e5).toISOString();
  let q = db.from('deals').select('id, name, amount, currency, close_date, stage_id, owner_email, closed_at, companies(name)')
    .or(`closed_at.is.null,closed_at.gte."${since}"`);
  if (sp.owner) q = q.eq('owner_email', sp.owner === 'me' ? me.email : sp.owner);
  const { data } = await q.order('close_date', { ascending: true, nullsFirst: false }).limit(2000);
  const deals: BoardDeal[] = (data ?? []).map((d: any) => ({ ...d, company: d.companies?.name ?? null }));
  const open = new Set(stages.filter((s) => s.kind === 'open').map((s) => s.id));
  const stageById = new Map(stages.map((s) => [s.id, s]));
  const openDeals = deals.filter((d) => open.has(d.stage_id));
  const total = openDeals.reduce((a, d) => a + (Number(d.amount) || 0), 0);
  const weighted = openDeals.reduce((a, d) => a + (Number(d.amount) || 0) * (stageById.get(d.stage_id)!.probability / 100), 0);
  const list = sp.view === 'list';
  const qs = (o: Record<string, string | undefined>) => '?' + new URLSearchParams(Object.entries({ owner: sp.owner, view: sp.view, ...o }).filter(([, v]) => v) as [string, string][]);

  return <>
    <div className="page-head">
      <div>
        <h1>{t.deal.title}</h1>
        <div className="muted sub">{t.deal.summary(openDeals.length, f.money(total), f.money(weighted))}</div>
      </div>
      <div className="row">
        <form className="row">
          {list && <input type="hidden" name="view" value="list" />}
          <select name="owner" defaultValue={sp.owner ?? ''} aria-label={t.common.owner}>
            <option value="">{t.common.allOwners}</option><option value="me">{t.common.mine}</option>
            {members.map((m) => <option key={m.email} value={m.email}>{m.name ?? m.email}</option>)}
          </select>
          <button className="btn">{t.common.filter}</button>
        </form>
        <Link className="btn" href={qs({ view: list ? undefined : 'list' })}>{list ? t.deal.board : t.deal.list}</Link>
        <Link href="/deals/new" className="btn-primary">{t.deal.new}</Link>
      </div>
    </div>
    {!stages.length ? <div className="empty card">{t.deal.noStages}</div> : list ? (
      <div className="tablewrap">
        <table className="list">
          <thead><tr><th>{t.deal.title}</th><th>{t.common.company}</th><th>{t.deal.stage}</th><th className="num">{t.deal.amount}</th><th>{t.deal.closeDate}</th><th>{t.common.owner}</th></tr></thead>
          <tbody>
            {deals.map((d) => {
              const s = stageById.get(d.stage_id);
              return (
                <tr key={d.id}>
                  <td><Link className="name" href={`/deals/${d.id}`}>{d.name}</Link></td>
                  <td>{d.company ?? ''}</td>
                  <td><span className={`chip ${s?.kind}`}>{s?.name}</span></td>
                  <td className="num">{f.money(d.amount, d.currency)}</td>
                  <td>{f.date(d.close_date)}</td>
                  <td className="muted">{d.owner_email?.split('@')[0] ?? ''}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!deals.length && <div className="empty">{t.deal.empty}</div>}
      </div>
    ) : <Board stages={stages} deals={deals} />}
    <p className="muted small">{t.deal.closedNote(CLOSED_DAYS)}</p>
  </>;
}
