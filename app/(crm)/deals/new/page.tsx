import Link from 'next/link';
import { listMembers, requireMember } from '@/lib/auth';
import { companyOptions, contactOptions, stages } from '@/lib/queries';
import { DealForm } from '../../_parts/forms';

export const metadata = { title: 'Ny affär' };

export default async function NewDeal({ searchParams }: { searchParams: Promise<{ company?: string }> }) {
  const [{ me }, members, companies, contacts, st, sp] = await Promise.all([requireMember(), listMembers(), companyOptions(), contactOptions(), stages(), searchParams]);
  return <>
    <div className="page-head"><div><Link href="/deals" className="small">← Affärer</Link><h1>Ny affär</h1></div></div>
    <div className="card" style={{ maxWidth: 820 }}>
      <DealForm members={members} me={me.email} companies={companies} contacts={contacts} stages={st} companyId={sp.company} />
    </div>
  </>;
}
