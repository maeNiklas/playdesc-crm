import { requireMember } from '@/lib/auth';
import { ActionForm } from '@/app/components/ActionForm';
import { importCsv } from '../actions';

export const metadata = { title: 'Importera' };

export default async function Import() {
  await requireMember();
  return <>
    <div className="page-head"><div><h1>Importera från CSV</h1><div className="muted sub">Exportera från Excel, HubSpot, Attio eller annat system och ladda upp här.</div></div></div>
    <div className="cols">
      <section className="card">
        <ActionForm action={importCsv} submit="Importera" pendingLabel="Importerar…">
          <fieldset className="row" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="small muted" style={{ marginBottom: 6 }}>Vad innehåller filen?</legend>
            <label className="row" style={{ color: 'var(--ink)', fontSize: 14 }}><input type="radio" name="kind" value="companies" defaultChecked /> Bolag</label>
            <label className="row" style={{ color: 'var(--ink)', fontSize: 14 }}><input type="radio" name="kind" value="contacts" /> Kontakter</label>
          </fieldset>
          <label>CSV-fil<input type="file" name="file" accept=".csv,text/csv" required /></label>
        </ActionForm>
      </section>
      <section className="card small">
        <h2>Kolumner som känns igen</h2>
        <p><strong>Bolag:</strong> Namn/Företag (krävs), Domän/Webbplats, Organisationsnummer, Bransch, Anställda, Ort, Land, Telefon, LinkedIn, Anteckningar.</p>
        <p><strong>Kontakter:</strong> Förnamn, Efternamn (eller Namn), E-post, Telefon, Titel, Företag, LinkedIn, Anteckningar. Bolag som saknas skapas automatiskt.</p>
        <p className="muted">Rubriker på svenska eller engelska. Komma eller semikolon som avgränsare. Dubbletter (samma domän, bolagsnamn eller e-post) hoppas över. Du blir ägare till det som importeras.</p>
      </section>
    </div>
  </>;
}
