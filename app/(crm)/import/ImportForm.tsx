'use client';

import { useRef, useState } from 'react';
import { useI18n } from '@/app/components/I18n';
import { mapHeaders, parseCsv } from '@/lib/csv';
import { IMPORT_CHUNK, IMPORT_FIELDS, rowsToRecords } from '@/lib/import';
import { importChunk, importDone } from '../actions';
import { isStaleDeployError } from '@/app/components/stale';

type State = { phase: 'idle' | 'running' | 'done' | 'error'; done: number; total: number; created: number; skipped: number; newCompanies: number; message?: string };
const IDLE: State = { phase: 'idle', done: 0, total: 0, created: 0, skipped: 0, newCompanies: 0 };

/** Läser CSV-filen i webbläsaren och importerar den i delar med förlopp. Ingen gräns för antal rader. */
export function ImportForm() {
  const { t } = useI18n();
  const [kind, setKind] = useState<'companies' | 'contacts'>('companies');
  const [s, setS] = useState<State>(IDLE);
  const cancel = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function run() {
    const file = fileRef.current?.files?.[0];
    if (!file) return setS({ ...IDLE, phase: 'error', message: t.import.chooseFile });
    const rows = parseCsv(await file.text());
    if (rows.length < 2) return setS({ ...IDLE, phase: 'error', message: t.import.noRows });
    const [header, ...data] = rows;
    const map = mapHeaders(header!, [...IMPORT_FIELDS[kind]]);
    if (kind === 'companies' && map.name === undefined) return setS({ ...IDLE, phase: 'error', message: t.import.noNameColumn });
    if (kind === 'contacts' && map.email === undefined && map.first_name === undefined && map.name === undefined)
      return setS({ ...IDLE, phase: 'error', message: t.import.noContactColumn });
    const records = rowsToRecords(data, map);
    cancel.current = false;
    let st: State = { ...IDLE, phase: 'running', total: records.length };
    setS(st);
    for (let i = 0; i < records.length; i += IMPORT_CHUNK) {
      if (cancel.current) { st = { ...st, phase: 'done', message: t.import.cancelled }; break; }
      let r;
      try { r = await importChunk(kind, records.slice(i, i + IMPORT_CHUNK)); }
      catch (e) { r = { created: 0, skipped: 0, newCompanies: 0, error: isStaleDeployError(e) ? t.common.appUpdated : String((e as Error).message) }; }
      if (r.error) { st = { ...st, phase: 'error', message: t.import.stopped(i, r.error) }; setS(st); break; }
      st = { ...st, done: Math.min(i + IMPORT_CHUNK, records.length), created: st.created + r.created, skipped: st.skipped + r.skipped, newCompanies: st.newCompanies + r.newCompanies };
      setS(st);
    }
    if (st.phase === 'running') st = { ...st, phase: 'done' };
    setS(st);
    await importDone().catch(() => undefined);
  }

  const running = s.phase === 'running';
  const pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
  const summary = kind === 'companies' ? t.import.doneCompanies(s.created, s.skipped) : t.import.doneContacts(s.created, s.newCompanies, s.skipped);

  return (
    <div className="form">
      <fieldset className="row" style={{ border: 0, padding: 0, margin: 0 }} disabled={running}>
        <legend className="small muted" style={{ marginBottom: 6 }}>{t.import.fileContains}</legend>
        <label className="row" style={{ color: 'var(--ink)', fontSize: 14 }}><input type="radio" name="kind" checked={kind === 'companies'} onChange={() => setKind('companies')} /> {t.company.title}</label>
        <label className="row" style={{ color: 'var(--ink)', fontSize: 14 }}><input type="radio" name="kind" checked={kind === 'contacts'} onChange={() => setKind('contacts')} /> {t.contact.title}</label>
      </fieldset>
      <label>{t.import.file}<input ref={fileRef} type="file" accept=".csv,text/csv" disabled={running} onChange={() => setS(IDLE)} /></label>
      <div className="row">
        <button type="button" className="btn-primary" disabled={running} onClick={run}>{running ? t.import.submitting : t.import.submit}</button>
        {running && <button type="button" className="btn" onClick={() => { cancel.current = true; }}>{t.import.cancel}</button>}
      </div>
      {s.phase !== 'idle' && s.total > 0 && (
        <div>
          <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${pct}%` }} /></div>
          <div className="muted small" style={{ marginTop: 6 }}>{t.import.progress(s.done, s.total)} · {summary}</div>
        </div>
      )}
      {s.phase === 'done' && <div className="notice ok" role="status">{s.message ? `${s.message} ` : ''}{summary}</div>}
      {s.phase === 'error' && <div className="notice err" role="alert">{s.message}</div>}
    </div>
  );
}
