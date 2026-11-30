import Link from 'next/link';
import { listMembers, requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { personName } from '@/lib/format';
import { searchTerm } from '@/lib/queries';
import { Avatar } from '@/app/components/Avatar';
import { Filters, PAGE_SIZE, Pager } from '../_parts/ListControls';

export async function generateMetadata() { return { title: (await i18n()).t.contact.title }; }

type SP = Promise<{ q?: string; owner?: string; page?: string }>;

export default async function Contacts({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [{ db, me }, members, { t, f }] = await Promise.all([requireMember(), listMembers(), i18n()]);
  const page = Math.max(1, Number(sp.page) || 1);
  let q = db.from('contacts').select('id, first_name, last_name, email, phone, title, owner_email, updated_at, companies(id, name)', { count: 'exact' });
  const term = searchTerm(sp.q ?? '');
  if (term) q = q.or(`first_name.ilike.%${term}%,last_name.ilike.%${term}%,email.ilike.%${term}%,title.ilike.%${term}%,phone.ilike.%${term}%`);
  if (sp.owner) q = q.eq('owner_email', sp.owner === 'me' ? me.email : sp.owner);
  const { data, count } = await q.order('first_name', { nullsFirst: false }).order('last_name').range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const rows = (data ?? []) as any[];

  return <>
    <div className="page-head">
      <div><h1>{t.contact.title}</h1><div className="muted sub">{t.contact.count(count ?? 0)}</div></div>
      <Link href="/contacts/new" className="btn-primary">{t.contact.new}</Link>
    </div>
    <Filters q={sp.q} owner={sp.owner} members={members} />
    <div className="tablewrap">
      <table className="list">
        <thead><tr><th>{t.common.name}</th><th>{t.contact.jobTitle}</th><th>{t.common.company}</th><th>{t.common.email}</th><th>{t.common.phone}</th><th>{t.common.owner}</th><th>{t.common.updated}</th></tr></thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id}>
              <td><Link className="name" href={`/contacts/${c.id}`}><Avatar label={personName(c)} round />{personName(c)}</Link></td>
              <td>{c.title ?? ''}</td>
              <td>{c.companies ? <Link href={`/companies/${c.companies.id}`}>{c.companies.name}</Link> : ''}</td>
              <td>{c.email ? <a href={`mailto:${c.email}`}>{c.email}</a> : ''}</td>
              <td>{c.phone ?? ''}</td>
              <td className="muted">{c.owner_email?.split('@')[0] ?? ''}</td>
              <td className="muted">{f.date(c.updated_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <div className="empty">{sp.q || sp.owner ? t.contact.emptyFiltered : t.contact.empty}</div>}
    </div>
    <Pager page={page} total={count ?? 0} params={{ q: sp.q, owner: sp.owner }} />
  </>;
}
