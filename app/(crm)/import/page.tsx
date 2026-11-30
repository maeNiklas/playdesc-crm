import { requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { ActionForm } from '@/app/components/ActionForm';
import { importCsv } from '../actions';

export async function generateMetadata() { return { title: (await i18n()).t.nav.import }; }

export default async function Import() {
  const [, { t }] = await Promise.all([requireMember(), i18n()]);
  return <>
    <div className="page-head"><div><h1>{t.import.title}</h1><div className="muted sub">{t.import.subtitle}</div></div></div>
    <div className="cols">
      <section className="card">
        <ActionForm action={importCsv} submit={t.import.submit} pendingLabel={t.import.submitting}>
          <fieldset className="row" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="small muted" style={{ marginBottom: 6 }}>{t.import.fileContains}</legend>
            <label className="row" style={{ color: 'var(--ink)', fontSize: 14 }}><input type="radio" name="kind" value="companies" defaultChecked /> {t.company.title}</label>
            <label className="row" style={{ color: 'var(--ink)', fontSize: 14 }}><input type="radio" name="kind" value="contacts" /> {t.contact.title}</label>
          </fieldset>
          <label>{t.import.file}<input type="file" name="file" accept=".csv,text/csv" required /></label>
        </ActionForm>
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
