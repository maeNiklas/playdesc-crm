import Link from 'next/link';
import { notFound } from 'next/navigation';
import { listMembers, requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { companyOptions, customFields } from '@/lib/queries';
import { CustomProps } from '../../_parts/CustomProps';
import { personName } from '@/lib/format';
import { Avatar } from '@/app/components/Avatar';
import { ConfirmButton } from '@/app/components/ConfirmButton';
import { deleteContact } from '../../actions';
import { ContactForm } from '../../_parts/forms';
import { RelatedActivity, RelatedTasks } from '../../_parts/Related';
import { ContactLinkup } from '../../_parts/LinkupPanels';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const [{ db }, { t }] = await Promise.all([requireMember(), i18n()]);
  const { data } = await db.from('contacts').select('first_name, last_name, email').eq('id', (await params).id).maybeSingle();
  return { title: data ? personName(data) : t.contact.title };
}

export default async function Contact({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [{ db, me }, members, companies, { t, f }, fields] = await Promise.all([requireMember(), listMembers(), companyOptions(), i18n(), customFields('contacts')]);
  const [{ data: c }, { data: deals }, { count: linkupOn }] = await Promise.all([
    db.from('contacts').select('*, companies(id, name)').eq('id', id).maybeSingle(),
    db.from('deals').select('id, name, amount, currency, close_date, stages(name, kind)').eq('contact_id', id).order('created_at', { ascending: false }),
    db.from('integrations').select('provider', { count: 'exact', head: true }).eq('provider', 'linkupapi'),
  ]);
  if (!c) notFound();
  const name = personName(c);

  return <>
    <div className="page-head">
      <div>
        <Link href="/contacts" className="small">← {t.contact.title}</Link>
        <div className="row" style={{ marginTop: 4 }}>
          <Avatar label={name} round /><h1>{name}</h1>
          {c.title && <span className="muted">{c.title}{c.companies ? ',' : ''}</span>}
          {c.companies && <Link href={`/companies/${c.companies.id}`}>{c.companies.name}</Link>}
        </div>
      </div>
      <ConfirmButton action={deleteContact.bind(null, c.id)} confirm={t.contact.confirmDelete(name)}>{t.common.delete}</ConfirmButton>
    </div>
    <div className="cols">
      <div>
        <section className="card">
          <dl className="props">
            <dt>{t.common.email}</dt><dd>{c.email ? <a href={`mailto:${c.email}`}>{c.email}</a> : '–'}</dd>
            <dt>{t.common.phone}</dt><dd>{c.phone ? <a href={`tel:${c.phone}`}>{c.phone}</a> : '–'}</dd>
            <dt>{t.common.linkedin}</dt><dd>{c.linkedin_url ? <a href={c.linkedin_url} target="_blank" rel="noreferrer">{t.common.open}</a> : '–'}</dd>
            <dt>{t.common.owner}</dt><dd>{c.owner_email ?? '–'}</dd>
            <CustomProps fields={fields} values={c.custom} />
            {c.notes && <><dt>{t.common.notes}</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{c.notes}</dd></>}
          </dl>
          <details className="edit" style={{ marginTop: 14 }}>
            <summary className="btn btn-sm">{t.common.edit}</summary>
            <ContactForm c={c} members={members} me={me.email} companies={companies} fields={fields} />
          </details>
        </section>
        <RelatedActivity refs={{ contact_id: c.id }} hide="contact" />
      </div>
      <div>
        <section className="card">
          <h2>{t.company.dealsHeading(deals?.length ?? 0)}</h2>
          {!deals?.length && <p className="muted small" style={{ margin: 0 }}>{t.contact.noDeals}</p>}
          {(deals ?? []).map((d: any) => (
            <div key={d.id} className="task">
              <div className="t-main">
                <Link href={`/deals/${d.id}`} className="name">{d.name}</Link>
                <div className="t-meta"><span className={`chip ${d.stages?.kind}`}>{d.stages?.name}</span><span>{f.money(d.amount, d.currency)}</span>{d.close_date && <span>{f.date(d.close_date)}</span>}</div>
              </div>
            </div>
          ))}
        </section>
        {!!linkupOn && <ContactLinkup contactId={c.id} hasLinkedIn={!!c.linkedin_url} hasEmail={!!c.email} />}
        <RelatedTasks refs={{ contact_id: c.id }} hide="contact" />
      </div>
    </div>
  </>;
}
