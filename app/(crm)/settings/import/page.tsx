import { requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { ImportForm } from './ImportForm';

export async function generateMetadata() { return { title: (await i18n()).t.nav.import }; }

export default async function Import() {
  const [, { t }] = await Promise.all([requireMember(), i18n()]);
  return <>
    <p className="muted" style={{ marginTop: 0 }}>{t.import.subtitle}</p>
    <div className="cols" style={{ marginTop: 0 }}>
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
