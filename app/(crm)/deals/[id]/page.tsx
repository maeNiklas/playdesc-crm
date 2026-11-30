import Link from 'next/link';
import { notFound } from 'next/navigation';
import { listMembers, requireMember } from '@/lib/auth';
import { companyOptions, contactOptions, stages as loadStages } from '@/lib/queries';
import { date, money, personName } from '@/lib/format';
import { ConfirmButton } from '@/app/components/ConfirmButton';
import { deleteDeal } from '../../actions';
import { DealForm } from '../../_parts/forms';
import { RelatedActivity, RelatedTasks } from '../../_parts/Related';
import { StagePicker } from './StagePicker';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { db } = await requireMember();
  const { data } = await db.from('deals').select('name').eq('id', (await params).id).maybeSingle();
  return { title: data?.name ?? 'Affär' };
}

export default async function Deal({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [{ db, me }, members, companies, contacts, stages] = await Promise.all([requireMember(), listMembers(), companyOptions(), contactOptions(), loadStages()]);
  const { data: d } = await db.from('deals').select('*, companies(id, name), contacts(id, first_name, last_name, email)').eq('id', id).maybeSingle();
  if (!d) notFound();
  const stage = stages.find((s) => s.id === d.stage_id);

  return <>
    <div className="page-head">
      <div>
        <Link href="/deals" className="small">← Affärer</Link>
        <div className="row" style={{ marginTop: 4 }}>
          <h1>{d.name}</h1>
          <span className={`chip ${stage?.kind}`}>{stage?.name}</span>
        </div>
        <div className="muted sub">{money(d.amount, d.currency)}{d.companies && <> · <Link href={`/companies/${d.companies.id}`}>{d.companies.name}</Link></>}</div>
      </div>
      <ConfirmButton action={deleteDeal.bind(null, d.id)} confirm={`Ta bort affären ${d.name}? Historik och uppgifter för affären tas också bort.`}>Ta bort</ConfirmButton>
    </div>
    <StagePicker dealId={d.id} current={d.stage_id} stages={stages} />
    <div className="cols">
      <div>
        <section className="card">
          <dl className="props">
            <dt>Belopp</dt><dd>{money(d.amount, d.currency)}</dd>
            <dt>Sannolikhet</dt><dd>{stage?.probability ?? 0} %</dd>
            <dt>Förväntat avslut</dt><dd>{date(d.close_date)}</dd>
            <dt>Bolag</dt><dd>{d.companies ? <Link href={`/companies/${d.companies.id}`}>{d.companies.name}</Link> : '–'}</dd>
            <dt>Kontaktperson</dt><dd>{d.contacts ? <Link href={`/contacts/${d.contacts.id}`}>{personName(d.contacts)}</Link> : '–'}</dd>
            <dt>Ägare</dt><dd>{d.owner_email ?? '–'}</dd>
            {d.closed_at && <><dt>Avslutad</dt><dd>{date(d.closed_at)}</dd></>}
            {d.lost_reason && <><dt>Förlustorsak</dt><dd>{d.lost_reason}</dd></>}
            {d.notes && <><dt>Anteckningar</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{d.notes}</dd></>}
          </dl>
          <details className="edit" style={{ marginTop: 14 }}>
            <summary className="btn btn-sm">Redigera</summary>
            <DealForm d={d} members={members} me={me.email} companies={companies} contacts={contacts} stages={stages} />
          </details>
        </section>
        <RelatedActivity refs={{ deal_id: d.id }} hide="deal" />
      </div>
      <div><RelatedTasks refs={{ deal_id: d.id }} hide="deal" /></div>
    </div>
  </>;
}
