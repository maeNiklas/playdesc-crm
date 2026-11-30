import Link from 'next/link';
import { listMembers, requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { searchTerm } from '@/lib/queries';
import { Avatar } from '@/app/components/Avatar';
import { Filters, PAGE_SIZE, Pager } from '../_parts/ListControls';

export async function generateMetadata() { return { title: (await i18n()).t.company.title }; }

const STATUSES = ['prospect', 'customer', 'partner', 'churned', 'other'];
type SP = Promise<{ q?: string; owner?: string; status?: string; page?: string }>;

export default async function Companies({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [{ db, me }, members, { t, f }] = await Promise.all([requireMember(), listMembers(), i18n()]);
  const page = Math.max(1, Number(sp.page) || 1);
  let q = db.from('companies').select('id, name, domain, industry, city, status, owner_email, updated_at, contacts(count), deals(count)', { count: 'exact' });
  const term = searchTerm(sp.q ?? '');
  if (term) q = q.or(`name.ilike.%${term}%,domain.ilike.%${term}%,org_number.ilike.%${term}%,city.ilike.%${term}%`);
  if (sp.owner) q = q.eq('owner_email', sp.owner === 'me' ? me.email : sp.owner);
  if (sp.status && STATUSES.includes(sp.status)) q = q.eq('status', sp.status);
  const { data, count } = await q.order('name').range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const rows = (data ?? []) as any[];

  return <>
    <div className="page-head">
      <div><h1>{t.company.title}</h1><div className="muted sub">{t.company.count(count ?? 0)}</div></div>
      <Link href="/companies/new" className="btn-primary">{t.company.new}</Link>
    </div>
    <Filters q={sp.q} owner={sp.owner} members={members}>
      <select name="status" defaultValue={sp.status ?? ''} aria-label={t.company.status}>
        <option value="">{t.company.allStatuses}</option>
        {STATUSES.map((v) => <option key={v} value={v}>{t.companyStatus[v]}</option>)}
      </select>
    </Filters>
    <div className="tablewrap">
      <table className="list">
        <thead><tr><th>{t.common.name}</th><th>{t.company.domain}</th><th>{t.company.status}</th><th>{t.company.industry}</th><th>{t.company.city}</th><th className="num">{t.company.colContacts}</th><th className="num">{t.company.colDeals}</th><th>{t.common.owner}</th><th>{t.common.updated}</th></tr></thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id}>
              <td><Link className="name" href={`/companies/${c.id}`}><Avatar label={c.name} />{c.name}</Link></td>
              <td className="muted">{c.domain ?? ''}</td>
              <td><span className="chip">{t.companyStatus[c.status]}</span></td>
              <td>{c.industry ?? ''}</td>
              <td>{c.city ?? ''}</td>
              <td className="num">{c.contacts?.[0]?.count ?? 0}</td>
              <td className="num">{c.deals?.[0]?.count ?? 0}</td>
              <td className="muted">{c.owner_email?.split('@')[0] ?? ''}</td>
              <td className="muted">{f.date(c.updated_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <div className="empty">{sp.q || sp.owner || sp.status ? t.company.emptyFiltered : t.company.empty}</div>}
    </div>
    <Pager page={page} total={count ?? 0} params={{ q: sp.q, owner: sp.owner, status: sp.status }} />
  </>;
}
