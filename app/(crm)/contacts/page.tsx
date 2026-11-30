import Link from 'next/link';
import { listMembers, requireMember } from '@/lib/auth';
import { date, personName } from '@/lib/format';
import { searchTerm } from '@/lib/queries';
import { Avatar } from '@/app/components/Avatar';
import { Filters, PAGE_SIZE, Pager } from '../_parts/ListControls';

export const metadata = { title: 'Kontakter' };

type SP = Promise<{ q?: string; owner?: string; page?: string }>;

export default async function Contacts({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [{ db, me }, members] = await Promise.all([requireMember(), listMembers()]);
  const page = Math.max(1, Number(sp.page) || 1);
  let q = db.from('contacts').select('id, first_name, last_name, email, phone, title, owner_email, updated_at, companies(id, name)', { count: 'exact' });
  const term = searchTerm(sp.q ?? '');
  if (term) q = q.or(`first_name.ilike.%${term}%,last_name.ilike.%${term}%,email.ilike.%${term}%,title.ilike.%${term}%,phone.ilike.%${term}%`);
  if (sp.owner) q = q.eq('owner_email', sp.owner === 'me' ? me.email : sp.owner);
  const { data, count } = await q.order('first_name', { nullsFirst: false }).order('last_name').range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const rows = (data ?? []) as any[];

  return <>
    <div className="page-head">
      <div><h1>Kontakter</h1><div className="muted sub">{count ?? 0} kontakter</div></div>
      <Link href="/contacts/new" className="btn-primary">Ny kontakt</Link>
    </div>
    <Filters q={sp.q} owner={sp.owner} members={members} />
    <div className="tablewrap">
      <table className="list">
        <thead><tr><th>Namn</th><th>Titel</th><th>Bolag</th><th>E-post</th><th>Telefon</th><th>Ägare</th><th>Uppdaterad</th></tr></thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id}>
              <td><Link className="name" href={`/contacts/${c.id}`}><Avatar label={personName(c)} round />{personName(c)}</Link></td>
              <td>{c.title ?? ''}</td>
              <td>{c.companies ? <Link href={`/companies/${c.companies.id}`}>{c.companies.name}</Link> : ''}</td>
              <td>{c.email ? <a href={`mailto:${c.email}`}>{c.email}</a> : ''}</td>
              <td>{c.phone ?? ''}</td>
              <td className="muted">{c.owner_email?.split('@')[0] ?? ''}</td>
              <td className="muted">{date(c.updated_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <div className="empty">Inga kontakter {sp.q || sp.owner ? 'matchar filtret' : 'ännu'}.</div>}
    </div>
    <Pager page={page} total={count ?? 0} params={{ q: sp.q, owner: sp.owner }} />
  </>;
}
