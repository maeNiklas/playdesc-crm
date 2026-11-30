import Link from 'next/link';
import { requireMember } from '@/lib/auth';
import { searchTerm } from '@/lib/queries';
import { money, personName } from '@/lib/format';
import { Avatar } from '@/app/components/Avatar';

export const metadata = { title: 'Sök' };

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams;
  const term = searchTerm(q);
  const { db } = await requireMember();
  const [companies, contacts, deals] = term ? await Promise.all([
    db.from('companies').select('id, name, domain, city').or(`name.ilike.%${term}%,domain.ilike.%${term}%,org_number.ilike.%${term}%`).order('name').limit(20),
    db.from('contacts').select('id, first_name, last_name, email, title, companies(name)').or(`first_name.ilike.%${term}%,last_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`).limit(20),
    db.from('deals').select('id, name, amount, currency, companies(name)').ilike('name', `%${term}%`).limit(20),
  ]).then((r) => r.map((x) => (x.data ?? []) as any[])) : [[], [], []];
  const total = companies!.length + contacts!.length + deals!.length;

  return <>
    <div className="page-head"><div><h1>Sök</h1><div className="muted sub">{term ? `${total} träffar för "${q}"` : 'Skriv något i sökfältet ovan.'}</div></div></div>
    {term && <div className="cols" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
      <section className="card"><h2>Bolag</h2>
        {companies!.map((c) => <div key={c.id} className="task"><Avatar label={c.name} /><div className="t-main"><Link href={`/companies/${c.id}`} className="name">{c.name}</Link><div className="t-meta">{c.domain}{c.city && <span>{c.city}</span>}</div></div></div>)}
        {!companies!.length && <p className="muted small">Inga bolag.</p>}
      </section>
      <section className="card"><h2>Kontakter</h2>
        {contacts!.map((c) => <div key={c.id} className="task"><Avatar label={personName(c)} round /><div className="t-main"><Link href={`/contacts/${c.id}`} className="name">{personName(c)}</Link><div className="t-meta">{c.title && <span>{c.title}</span>}{c.companies?.name && <span>{c.companies.name}</span>}</div></div></div>)}
        {!contacts!.length && <p className="muted small">Inga kontakter.</p>}
      </section>
      <section className="card"><h2>Affärer</h2>
        {deals!.map((d) => <div key={d.id} className="task"><div className="t-main"><Link href={`/deals/${d.id}`} className="name">{d.name}</Link><div className="t-meta"><span>{money(d.amount, d.currency)}</span>{d.companies?.name && <span>{d.companies.name}</span>}</div></div></div>)}
        {!deals!.length && <p className="muted small">Inga affärer.</p>}
      </section>
    </div>}
  </>;
}
