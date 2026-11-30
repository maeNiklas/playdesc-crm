import Link from 'next/link';
import { requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { searchTerm } from '@/lib/queries';
import { personName } from '@/lib/format';
import { Avatar } from '@/app/components/Avatar';

export async function generateMetadata() { return { title: (await i18n()).t.search.title }; }

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams;
  const term = searchTerm(q);
  const [{ db }, { t, f }] = await Promise.all([requireMember(), i18n()]);
  const [companies, contacts, deals] = term ? await Promise.all([
    db.from('companies').select('id, name, domain, city').or(`name.ilike.%${term}%,domain.ilike.%${term}%,org_number.ilike.%${term}%`).order('name').limit(20),
    db.from('contacts').select('id, first_name, last_name, email, title, companies(name)').or(`first_name.ilike.%${term}%,last_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`).limit(20),
    db.from('deals').select('id, name, amount, currency, companies(name)').ilike('name', `%${term}%`).limit(20),
  ]).then((r) => r.map((x) => (x.data ?? []) as any[])) : [[], [], []];
  const total = companies!.length + contacts!.length + deals!.length;

  return <>
    <div className="page-head"><div><h1>{t.search.title}</h1><div className="muted sub">{term ? t.search.hits(total, q) : t.search.prompt}</div></div></div>
    {term && <div className="cols" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
      <section className="card"><h2>{t.company.title}</h2>
        {companies!.map((c) => <div key={c.id} className="task"><Avatar label={c.name} /><div className="t-main"><Link href={`/companies/${c.id}`} className="name">{c.name}</Link><div className="t-meta">{c.domain}{c.city && <span>{c.city}</span>}</div></div></div>)}
        {!companies!.length && <p className="muted small">{t.search.noCompanies}</p>}
      </section>
      <section className="card"><h2>{t.contact.title}</h2>
        {contacts!.map((c) => <div key={c.id} className="task"><Avatar label={personName(c)} round /><div className="t-main"><Link href={`/contacts/${c.id}`} className="name">{personName(c)}</Link><div className="t-meta">{c.title && <span>{c.title}</span>}{c.companies?.name && <span>{c.companies.name}</span>}</div></div></div>)}
        {!contacts!.length && <p className="muted small">{t.search.noContacts}</p>}
      </section>
      <section className="card"><h2>{t.deal.title}</h2>
        {deals!.map((d) => <div key={d.id} className="task"><div className="t-main"><Link href={`/deals/${d.id}`} className="name">{d.name}</Link><div className="t-meta"><span>{f.money(d.amount, d.currency)}</span>{d.companies?.name && <span>{d.companies.name}</span>}</div></div></div>)}
        {!deals!.length && <p className="muted small">{t.search.noDeals}</p>}
      </section>
    </div>}
  </>;
}
