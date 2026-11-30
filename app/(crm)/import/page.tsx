import { requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { ImportForm } from './ImportForm';

export async function generateMetadata() { return { title: (await i18n()).t.nav.import }; }

export default async function Import() {
  const [, { t }] = await Promise.all([requireMember(), i18n()]);
  return <>
    <div className="page-head"><div><h1>{t.import.title}</h1><div className="muted sub">{t.import.subtitle}</div></div></div>
    <div className="cols">
      <section className="card">
        <ImportForm />
      </section>
      <section className="card small">
        <h2>{t.import.columns}</h2>
        <p><strong>{t.company.title}:</strong> {t.import.companiesHelp}</p>
        <p><strong>{t.contact.title}:</strong> {t.import.contactsHelp}</p>
        <p className="muted">{t.import.rules}</p>
      </section>
    </div>
  </>;
}
