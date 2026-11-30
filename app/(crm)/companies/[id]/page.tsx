import Link from 'next/link';
import { notFound } from 'next/navigation';
import { listMembers, requireMember } from '@/lib/auth';
import { contactOptions, stages as loadStages } from '@/lib/queries';
import { date, money, personName, STATUS_LABEL } from '@/lib/format';
import { Avatar } from '@/app/components/Avatar';
import { ConfirmButton } from '@/app/components/ConfirmButton';
import { deleteCompany } from '../../actions';
import { CompanyForm, ContactForm, DealForm } from '../../_parts/forms';
import { RelatedActivity, RelatedTasks } from '../../_parts/Related';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { db } = await requireMember();
  const { data } = await db.from('companies').select('name').eq('id', (await params).id).maybeSingle();
  return { title: data?.name ?? 'Bolag' };
}

export default async function Company({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [{ db, me }, members] = await Promise.all([requireMember(), listMembers()]);
  const [{ data: c }, { data: contacts }, { data: deals }, stages, allContacts] = await Promise.all([
    db.from('companies').select('*').eq('id', id).maybeSingle(),
    db.from('contacts').select('id, first_name, last_name, email, phone, title').eq('company_id', id).order('first_name'),
    db.from('deals').select('id, name, amount, currency, close_date, stages(name, kind)').eq('company_id', id).order('created_at', { ascending: false }),
    loadStages(),
    contactOptions(id),
  ]);
  if (!c) notFound();
  const site = c.domain ? `https://${c.domain}` : null;

  return <>
    <div className="page-head">
      <div>
        <Link href="/companies" className="small">← Bolag</Link>
        <div className="row" style={{ marginTop: 4 }}><Avatar label={c.name} /><h1>{c.name}</h1><span className="chip">{STATUS_LABEL[c.status]}</span></div>
      </div>
      <ConfirmButton action={deleteCompany.bind(null, c.id)} confirm={`Ta bort ${c.name}? Historik och uppgifter för bolaget tas också bort. Kontakter och affärer behålls utan bolag.`}>Ta bort</ConfirmButton>
    </div>
    <div className="cols">
      <div>
        <section className="card">
          <dl className="props">
            <dt>Webbplats</dt><dd>{site ? <a href={site} target="_blank" rel="noreferrer">{c.domain}</a> : '–'}</dd>
            <dt>Org.nr</dt><dd>{c.org_number ?? '–'}</dd>
            <dt>Bransch</dt><dd>{c.industry ?? '–'}</dd>
            <dt>Anställda</dt><dd>{c.employees ?? '–'}</dd>
            <dt>Ort</dt><dd>{[c.city, c.country].filter(Boolean).join(', ') || '–'}</dd>
            <dt>Telefon</dt><dd>{c.phone ? <a href={`tel:${c.phone}`}>{c.phone}</a> : '–'}</dd>
            <dt>LinkedIn</dt><dd>{c.linkedin_url ? <a href={c.linkedin_url} target="_blank" rel="noreferrer">Öppna</a> : '–'}</dd>
            <dt>Ägare</dt><dd>{c.owner_email ?? '–'}</dd>
            {c.notes && <><dt>Anteckningar</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{c.notes}</dd></>}
          </dl>
          <details className="edit" style={{ marginTop: 14 }}>
            <summary className="btn btn-sm">Redigera</summary>
            <CompanyForm c={c} members={members} me={me.email} />
          </details>
        </section>
        <RelatedActivity refs={{ company_id: c.id }} hide="company" />
      </div>
      <div>
        <section className="card">
          <h2>Kontakter ({contacts?.length ?? 0})</h2>
          {(contacts ?? []).map((p) => (
            <div key={p.id} className="task">
              <Avatar label={personName(p)} round />
              <div className="t-main">
                <Link href={`/contacts/${p.id}`} className="name">{personName(p)}</Link>
                <div className="t-meta">{p.title && <span>{p.title}</span>}{p.email && <a href={`mailto:${p.email}`}>{p.email}</a>}{p.phone && <span>{p.phone}</span>}</div>
              </div>
            </div>
          ))}
          <details className="edit" style={{ marginTop: 10 }}>
            <summary className="btn btn-sm">Lägg till kontakt</summary>
            <ContactForm members={members} me={me.email} companies={[]} companyId={c.id} stay />
          </details>
        </section>
        <section className="card">
          <h2>Affärer ({deals?.length ?? 0})</h2>
          {(deals ?? []).map((d: any) => (
            <div key={d.id} className="task">
              <div className="t-main">
                <Link href={`/deals/${d.id}`} className="name">{d.name}</Link>
                <div className="t-meta">
                  <span className={`chip ${d.stages?.kind}`}>{d.stages?.name}</span>
                  <span>{money(d.amount, d.currency)}</span>
                  {d.close_date && <span>{date(d.close_date)}</span>}
                </div>
              </div>
            </div>
          ))}
          <details className="edit" style={{ marginTop: 10 }}>
            <summary className="btn btn-sm">Ny affär</summary>
            <DealForm members={members} me={me.email} companies={[]} contacts={allContacts} stages={stages} companyId={c.id} stay />
          </details>
        </section>
        <RelatedTasks refs={{ company_id: c.id }} hide="company" />
      </div>
    </div>
  </>;
}
