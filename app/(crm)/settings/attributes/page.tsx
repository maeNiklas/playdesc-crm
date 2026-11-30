import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { customFields } from '@/lib/queries';
import type { FieldObject } from '@/lib/fields';
import type { Dict } from '@/lib/i18n';
import { AddField, FieldRow } from './client';

export async function generateMetadata() { return { title: (await i18n()).t.fields.nav }; }

/** Inbyggda attribut per objekt: nyckel, namn och typ (för översikten). */
function builtIn(t: Dict, o: FieldObject): [string, string, string][] {
  const T = t.fields.types;
  if (o === 'companies') return [
    ['name', t.import.fieldCompanyName, `${T.text} · ${t.fields.required}`], ['domain', t.company.domain, T.text!], ['org_number', t.company.orgNumber, T.text!],
    ['status', t.company.status, T.select!], ['owner_email', t.common.owner, t.fields.user], ['industry', t.company.industry, T.text!],
    ['employees', t.company.employees, T.number!], ['city', t.company.city, T.text!], ['country', t.company.country, T.text!],
    ['phone', t.common.phone, T.text!], ['linkedin_url', t.common.linkedin, T.url!], ['notes', t.common.notes, T.textarea!],
  ];
  return [
    ['first_name', t.contact.firstName, T.text!], ['last_name', t.contact.lastName, T.text!], ['email', t.common.email, T.email!],
    ['phone', t.common.phone, T.text!], ['title', t.contact.jobTitle, T.text!], ['company_id', t.common.company, `${t.fields.relation} → ${t.company.title}`],
    ['owner_email', t.common.owner, t.fields.user], ['linkedin_url', t.common.linkedin, T.url!], ['notes', t.common.notes, T.textarea!],
  ];
}

export default async function Attributes({ searchParams }: { searchParams: Promise<{ object?: string }> }) {
  const object: FieldObject = (await searchParams).object === 'contacts' ? 'contacts' : 'companies';
  const [, { t }, fields] = await Promise.all([requireAdmin(), i18n(), customFields(object)]);
  return <>
    <p className="muted" style={{ marginTop: 0 }}>{t.fields.help}</p>
    <div className="tabs">
      <Link href="?object=companies" aria-current={object === 'companies' ? 'page' : undefined}>{t.company.title}</Link>
      <Link href="?object=contacts" aria-current={object === 'contacts' ? 'page' : undefined}>{t.contact.title}</Link>
    </div>
    <section className="card">
      <h2>{t.fields.custom}</h2>
      {!fields.length ? <p className="muted small" style={{ margin: 0 }}>{t.fields.none}</p> : (
        <div className="tablewrap">
          <table className="list">
            <thead><tr><th>{t.fields.label}</th><th>{t.fields.type}</th><th>{t.fields.key}</th><th /></tr></thead>
            <tbody>{fields.map((f, i) => <FieldRow key={f.id} field={f} first={i === 0} last={i === fields.length - 1} />)}</tbody>
          </table>
        </div>
      )}
      <h2 style={{ marginTop: 18 }}>{t.fields.newField}</h2>
      <AddField object={object} />
    </section>
    <section className="card">
      <h2>{t.fields.builtIn}</h2>
      <div className="tablewrap">
        <table className="list">
          <thead><tr><th>{t.fields.label}</th><th>{t.fields.type}</th><th>{t.fields.key}</th><th /></tr></thead>
          <tbody>
            {builtIn(t, object).map(([key, label, type]) => (
              <tr key={key}><td>{label}</td><td className="muted">{type}</td><td className="muted"><code>{key}</code></td><td><span className="chip">{t.fields.system}</span></td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  </>;
}
