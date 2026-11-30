import Link from 'next/link';
import { listMembers, requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { customFields } from '@/lib/queries';
import { CompanyForm } from '../../_parts/forms';

export async function generateMetadata() { return { title: (await i18n()).t.company.new }; }

export default async function NewCompany() {
  const [{ me }, members, { t }, fields] = await Promise.all([requireMember(), listMembers(), i18n(), customFields('companies')]);
  return <>
    <div className="page-head"><div><Link href="/companies" className="small">← {t.company.title}</Link><h1>{t.company.new}</h1></div></div>
    <div className="card" style={{ maxWidth: 820 }}><CompanyForm members={members} me={me.email} fields={fields} /></div>
  </>;
}
