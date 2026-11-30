import Link from 'next/link';
import { listMembers, requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { companyOptions, contactOptions, stages } from '@/lib/queries';
import { DealForm } from '../../_parts/forms';

export async function generateMetadata() { return { title: (await i18n()).t.deal.new }; }

export default async function NewDeal({ searchParams }: { searchParams: Promise<{ company?: string }> }) {
  const [{ me }, members, companies, contacts, st, sp, { t }] = await Promise.all([requireMember(), listMembers(), companyOptions(), contactOptions(), stages(), searchParams, i18n()]);
  return <>
    <div className="page-head"><div><Link href="/deals" className="small">← {t.deal.title}</Link><h1>{t.deal.new}</h1></div></div>
    <div className="card" style={{ maxWidth: 820 }}>
      <DealForm members={members} me={me.email} companies={companies} contacts={contacts} stages={st} companyId={sp.company} />
    </div>
  </>;
}
