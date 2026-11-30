import Link from 'next/link';
import { notFound } from 'next/navigation';
import { listMembers, requireMember } from '@/lib/auth';
import { companyOptions } from '@/lib/queries';
import { date, money, personName } from '@/lib/format';
import { Avatar } from '@/app/components/Avatar';
import { ConfirmButton } from '@/app/components/ConfirmButton';
import { deleteContact } from '../../actions';
import { ContactForm } from '../../_parts/forms';
import { RelatedActivity, RelatedTasks } from '../../_parts/Related';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { db } = await requireMember();
  const { data } = await db.from('contacts').select('first_name, last_name, email').eq('id', (await params).id).maybeSingle();
  return { title: data ? personName(data) : 'Kontakt' };
}

export default async function Contact({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [{ db, me }, members, companies] = await Promise.all([requireMember(), listMembers(), companyOptions()]);
  const [{ data: c }, { data: deals }] = await Promise.all([
    db.from('contacts').select('*, companies(id, name)').eq('id', id).maybeSingle(),
    db.from('deals').select('id, name, amount, currency, close_date, stages(name, kind)').eq('contact_id', id).order('created_at', { ascending: false }),
  ]);
  if (!c) notFound();
  const name = personName(c);

  return <>
    <div className="page-head">
      <div>
        <Link href="/contacts" className="small">← Kontakter</Link>
        <div className="row" style={{ marginTop: 4 }}>
          <Avatar label={name} round /><h1>{name}</h1>
          {c.title && <span className="muted">{c.title}{c.companies ? ',' : ''}</span>}
          {c.companies && <Link href={`/companies/${c.companies.id}`}>{c.companies.name}</Link>}
        </div>
      </div>
      <ConfirmButton action={deleteContact.bind(null, c.id)} confirm={`Ta bort ${name}? Kontaktens historik och uppgifter tas också bort.`}>Ta bort</ConfirmButton>
    </div>
    <div className="cols">
      <div>
        <section className="card">
          <dl className="props">
            <dt>E-post</dt><dd>{c.email ? <a href={`mailto:${c.email}`}>{c.email}</a> : '–'}</dd>
            <dt>Telefon</dt><dd>{c.phone ? <a href={`tel:${c.phone}`}>{c.phone}</a> : '–'}</dd>
            <dt>LinkedIn</dt><dd>{c.linkedin_url ? <a href={c.linkedin_url} target="_blank" rel="noreferrer">Öppna</a> : '–'}</dd>
            <dt>Ägare</dt><dd>{c.owner_email ?? '–'}</dd>
            {c.notes && <><dt>Anteckningar</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{c.notes}</dd></>}
          </dl>
          <details className="edit" style={{ marginTop: 14 }}>
            <summary className="btn btn-sm">Redigera</summary>
            <ContactForm c={c} members={members} me={me.email} companies={companies} />
          </details>
        </section>
        <RelatedActivity refs={{ contact_id: c.id }} hide="contact" />
      </div>
      <div>
        <section className="card">
          <h2>Affärer ({deals?.length ?? 0})</h2>
          {!deals?.length && <p className="muted small" style={{ margin: 0 }}>Kontakten är inte kopplad till någon affär.</p>}
          {(deals ?? []).map((d: any) => (
            <div key={d.id} className="task">
              <div className="t-main">
                <Link href={`/deals/${d.id}`} className="name">{d.name}</Link>
                <div className="t-meta"><span className={`chip ${d.stages?.kind}`}>{d.stages?.name}</span><span>{money(d.amount, d.currency)}</span>{d.close_date && <span>{date(d.close_date)}</span>}</div>
              </div>
            </div>
          ))}
        </section>
        <RelatedTasks refs={{ contact_id: c.id }} hide="contact" />
      </div>
    </div>
  </>;
}
