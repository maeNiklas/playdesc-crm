import Link from 'next/link';
import { listMembers, requireMember } from '@/lib/auth';
import { companyOptions } from '@/lib/queries';
import { ContactForm } from '../../_parts/forms';

export const metadata = { title: 'Ny kontakt' };

export default async function NewContact({ searchParams }: { searchParams: Promise<{ company?: string }> }) {
  const [{ me }, members, companies, sp] = await Promise.all([requireMember(), listMembers(), companyOptions(), searchParams]);
  return <>
    <div className="page-head"><div><Link href="/contacts" className="small">← Kontakter</Link><h1>Ny kontakt</h1></div></div>
    <div className="card" style={{ maxWidth: 820 }}><ContactForm members={members} me={me.email} companies={companies} companyId={sp.company} /></div>
  </>;
}
