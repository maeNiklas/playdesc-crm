import Link from 'next/link';
import { listMembers, requireMember } from '@/lib/auth';
import { CompanyForm } from '../../_parts/forms';

export const metadata = { title: 'Nytt bolag' };

export default async function NewCompany() {
  const [{ me }, members] = await Promise.all([requireMember(), listMembers()]);
  return <>
    <div className="page-head"><div><Link href="/companies" className="small">← Bolag</Link><h1>Nytt bolag</h1></div></div>
    <div className="card" style={{ maxWidth: 820 }}><CompanyForm members={members} me={me.email} /></div>
  </>;
}
