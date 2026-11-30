import Link from 'next/link';
import { listMembers, requireMember } from '@/lib/auth';
import { date, STATUS_LABEL } from '@/lib/format';
import { searchTerm } from '@/lib/queries';
import { Avatar } from '@/app/components/Avatar';
import { Filters, PAGE_SIZE, Pager } from '../_parts/ListControls';

export const metadata = { title: 'Bolag' };

type SP = Promise<{ q?: string; owner?: string; status?: string; page?: string }>;

export default async function Companies({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [{ db, me }, members] = await Promise.all([requireMember(), listMembers()]);
  const page = Math.max(1, Number(sp.page) || 1);
  let q = db.from('companies').select('id, name, domain, industry, city, status, owner_email, updated_at, contacts(count), deals(count)', { count: 'exact' });
  const term = searchTerm(sp.q ?? '');
  if (term) q = q.or(`name.ilike.%${term}%,domain.ilike.%${term}%,org_number.ilike.%${term}%,city.ilike.%${term}%`);
  if (sp.owner) q = q.eq('owner_email', sp.owner === 'me' ? me.email : sp.owner);
  if (sp.status && sp.status in STATUS_LABEL) q = q.eq('status', sp.status);
  const { data, count } = await q.order('name').range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const rows = (data ?? []) as any[];

  return <>
    <div className="page-head">
      <div><h1>Bolag</h1><div className="muted sub">{count ?? 0} bolag</div></div>
      <Link href="/companies/new" className="btn-primary">Nytt bolag</Link>
    </div>
    <Filters q={sp.q} owner={sp.owner} members={members}>
      <select name="status" defaultValue={sp.status ?? ''} aria-label="Status">
        <option value="">Alla statusar</option>
        {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </Filters>
    <div className="tablewrap">
      <table className="list">
        <thead><tr><th>Namn</th><th>Domän</th><th>Status</th><th>Bransch</th><th>Ort</th><th className="num">Kontakter</th><th className="num">Affärer</th><th>Ägare</th><th>Uppdaterad</th></tr></thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id}>
              <td><Link className="name" href={`/companies/${c.id}`}><Avatar label={c.name} />{c.name}</Link></td>
              <td className="muted">{c.domain ?? ''}</td>
              <td><span className="chip">{STATUS_LABEL[c.status]}</span></td>
              <td>{c.industry ?? ''}</td>
              <td>{c.city ?? ''}</td>
              <td className="num">{c.contacts?.[0]?.count ?? 0}</td>
              <td className="num">{c.deals?.[0]?.count ?? 0}</td>
              <td className="muted">{c.owner_email?.split('@')[0] ?? ''}</td>
              <td className="muted">{date(c.updated_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <div className="empty">Inga bolag {sp.q || sp.owner || sp.status ? 'matchar filtret' : 'ännu – skapa ett eller importera från CSV'}.</div>}
    </div>
    <Pager page={page} total={count ?? 0} params={{ q: sp.q, owner: sp.owner, status: sp.status }} />
  </>;
}
