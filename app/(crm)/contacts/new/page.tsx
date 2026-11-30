import Link from 'next/link';
import { listMembers, requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { companyOptions } from '@/lib/queries';
import { ContactForm } from '../../_parts/forms';

export async function generateMetadata() { return { title: (await i18n()).t.contact.new }; }

export default async function NewContact({ searchParams }: { searchParams: Promise<{ company?: string }> }) {
  const [{ me }, members, companies, sp, { t }] = await Promise.all([requireMember(), listMembers(), companyOptions(), searchParams, i18n()]);
  return <>
    <div className="page-head"><div><Link href="/contacts" className="small">← {t.contact.title}</Link><h1>{t.contact.new}</h1></div></div>
    <div className="card" style={{ maxWidth: 820 }}><ContactForm members={members} me={me.email} companies={companies} companyId={sp.company} /></div>
  </>;
}
