import Link from 'next/link';
import { notFound } from 'next/navigation';
import { listMembers, requireMember } from '@/lib/auth';
import { companyOptions, contactOptions, stages as loadStages } from '@/lib/queries';
import { personName } from '@/lib/format';
import { i18n } from '@/lib/locale';
import { ConfirmButton } from '@/app/components/ConfirmButton';
import { deleteDeal } from '../../actions';
import { DealForm } from '../../_parts/forms';
import { RelatedActivity, RelatedTasks } from '../../_parts/Related';
import { StagePicker } from './StagePicker';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const [{ db }, { t }] = await Promise.all([requireMember(), i18n()]);
  const { data } = await db.from('deals').select('name').eq('id', (await params).id).maybeSingle();
  return { title: data?.name ?? t.deal.title };
}

export default async function Deal({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [{ db, me }, members, companies, contacts, stages, { t, f }] = await Promise.all([requireMember(), listMembers(), companyOptions(), contactOptions(), loadStages(), i18n()]);
  const { data: d } = await db.from('deals').select('*, companies(id, name), contacts(id, first_name, last_name, email)').eq('id', id).maybeSingle();
  if (!d) notFound();
  const stage = stages.find((s) => s.id === d.stage_id);

  return <>
    <div className="page-head">
      <div>
        <Link href="/deals" className="small">← {t.deal.title}</Link>
        <div className="row" style={{ marginTop: 4 }}>
          <h1>{d.name}</h1>
          <span className={`chip ${stage?.kind}`}>{stage?.name}</span>
        </div>
        <div className="muted sub">{f.money(d.amount, d.currency)}{d.companies && <> · <Link href={`/companies/${d.companies.id}`}>{d.companies.name}</Link></>}</div>
      </div>
      <ConfirmButton action={deleteDeal.bind(null, d.id)} confirm={t.deal.confirmDelete(d.name)}>{t.common.delete}</ConfirmButton>
    </div>
    <StagePicker dealId={d.id} current={d.stage_id} stages={stages} />
    <div className="cols">
      <div>
        <section className="card">
          <dl className="props">
            <dt>{t.deal.amount}</dt><dd>{f.money(d.amount, d.currency)}</dd>
            <dt>{t.deal.probability}</dt><dd>{stage?.probability ?? 0} %</dd>
            <dt>{t.deal.closeDate}</dt><dd>{f.date(d.close_date)}</dd>
            <dt>{t.common.company}</dt><dd>{d.companies ? <Link href={`/companies/${d.companies.id}`}>{d.companies.name}</Link> : '–'}</dd>
            <dt>{t.deal.contactPerson}</dt><dd>{d.contacts ? <Link href={`/contacts/${d.contacts.id}`}>{personName(d.contacts)}</Link> : '–'}</dd>
            <dt>{t.common.owner}</dt><dd>{d.owner_email ?? '–'}</dd>
            {d.closed_at && <><dt>{t.deal.closed}</dt><dd>{f.date(d.closed_at)}</dd></>}
            {d.lost_reason && <><dt>{t.deal.lostReason}</dt><dd>{d.lost_reason}</dd></>}
            {d.notes && <><dt>{t.common.notes}</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{d.notes}</dd></>}
          </dl>
          <details className="edit" style={{ marginTop: 14 }}>
            <summary className="btn btn-sm">{t.common.edit}</summary>
            <DealForm d={d} members={members} me={me.email} companies={companies} contacts={contacts} stages={stages} />
          </details>
        </section>
        <RelatedActivity refs={{ deal_id: d.id }} hide="deal" />
      </div>
      <div><RelatedTasks refs={{ deal_id: d.id }} hide="deal" /></div>
    </div>
  </>;
}
