'use client';

import { useRef, useState } from 'react';
import { useI18n } from '@/app/components/I18n';
import { isStaleDeployError } from '@/app/components/stale';
import { mapHeaders, normalizeHeader, parseCsv } from '@/lib/csv';
import type { CustomField } from '@/lib/fields';
import { IMPORT_CHUNK, IMPORT_FIELDS, rowsToRecords } from '@/lib/import';
import type { Dict } from '@/lib/i18n';
import { importChunk, importDone } from '../../actions';

type Kind = 'companies' | 'contacts';
type Run = { phase: 'idle' | 'running' | 'done' | 'error'; done: number; total: number; created: number; skipped: number; newCompanies: number; message?: string };
const IDLE: Run = { phase: 'idle', done: 0, total: 0, created: 0, skipped: 0, newCompanies: 0 };

function fieldLabel(t: Dict, kind: Kind, f: string, custom: CustomField[] = []) {
  if (f.startsWith('cf_')) return custom.find((c) => `cf_${c.key}` === f)?.label ?? f;
  const L: Record<string, string> = {
    name: kind === 'companies' ? t.import.fieldCompanyName : t.import.fieldFullName,
    domain: t.company.domain, org_number: t.company.orgNumber, industry: t.company.industry, employees: t.company.employees,
    city: t.company.city, country: t.company.country, phone: t.common.phone, linkedin_url: t.common.linkedin, notes: t.common.notes,
    company: t.common.company, first_name: t.contact.firstName, last_name: t.contact.lastName, email: t.common.email, title: t.contact.jobTitle,
  };
  return L[f] ?? f;
}

/**
 * Import i två steg: 1) välj typ och fil, 2) kontrollera kopplingen kolumn → fält (förifylld automatiskt) och importera.
 * Filen läses i webbläsaren och skickas i delar, så det finns ingen radgräns.
 */
export function ImportForm({ custom }: { custom: Record<Kind, CustomField[]> }) {
  const { t } = useI18n();
  const [kind, setKind] = useState<Kind>('companies');
  const [file, setFile] = useState<{ name: string; header: string[]; data: string[][] } | null>(null);
  const [map, setMap] = useState<Record<string, number>>({});
  const [run, setRun] = useState<Run>(IDLE);
  const [fileError, setFileError] = useState('');
  const cancel = useRef(false);
  const fieldsOf = (k: Kind) => [...IMPORT_FIELDS[k], ...custom[k].map((c) => `cf_${c.key}`)];
  /** Gissar kopplingen: inbyggda fält via kända rubriker, egna attribut via sitt namn. */
  const autoMap = (header: string[], k: Kind) => {
    const m = mapHeaders(header, IMPORT_FIELDS[k], k);
    const used = new Set(Object.values(m));
    for (const c of custom[k]) {
      const want = [normalizeHeader(c.label), normalizeHeader(c.key)];
      const i = header.findIndex((h, j) => !used.has(j) && want.includes(normalizeHeader(h)));
      if (i >= 0) { m[`cf_${c.key}`] = i; used.add(i); }
    }
    return m;
  };

  async function pick(f: File | undefined, k: Kind = kind) {
    setRun(IDLE); setFileError(''); setFile(null);
    if (!f) return;
    const rows = parseCsv(await f.text());
    if (rows.length < 2) { setFileError(t.import.noRows); return; }
    const [header, ...data] = rows;
    setFile({ name: f.name, header: header!.map((h, i) => h.trim() || `#${i + 1}`), data });
    setMap(autoMap(header!, k));
  }

  function changeKind(k: Kind) {
    setKind(k); setRun(IDLE);
    if (file) setMap(autoMap(file.header, k));
  }

  const missingRequired = kind === 'companies' ? map.name === undefined
    : map.email === undefined && map.first_name === undefined && map.last_name === undefined && map.name === undefined;

  async function start() {
    if (!file || missingRequired) return;
    const records = rowsToRecords(file.data, map);
    cancel.current = false;
    let st: Run = { ...IDLE, phase: 'running', total: records.length };
    setRun(st);
    for (let i = 0; i < records.length; i += IMPORT_CHUNK) {
      if (cancel.current) { st = { ...st, phase: 'done', message: t.import.cancelled }; break; }
      let r;
      try { r = await importChunk(kind, records.slice(i, i + IMPORT_CHUNK)); }
      catch (e) { r = { created: 0, skipped: 0, newCompanies: 0, error: isStaleDeployError(e) ? t.common.appUpdated : String((e as Error).message) }; }
      if (r.error) { st = { ...st, phase: 'error', message: t.import.stopped(i, r.error) }; setRun(st); break; }
      st = { ...st, done: Math.min(i + IMPORT_CHUNK, records.length), created: st.created + r.created, skipped: st.skipped + r.skipped, newCompanies: st.newCompanies + r.newCompanies };
      setRun(st);
    }
    if (st.phase === 'running') st = { ...st, phase: 'done' };
    setRun(st);
    await importDone().catch(() => undefined);
  }

  const running = run.phase === 'running';
  const pct = run.total ? Math.round((run.done / run.total) * 100) : 0;
  const summary = kind === 'companies' ? t.import.doneCompanies(run.created, run.skipped) : t.import.doneContacts(run.created, run.newCompanies, run.skipped);
  const sample = (col: number | undefined) => {
    if (col === undefined || !file) return '';
    return file.data.slice(0, 3).map((r) => r[col]?.trim()).filter(Boolean).join(' · ');
  };

  return (
    <div className="form">
      <fieldset className="row" style={{ border: 0, padding: 0, margin: 0 }} disabled={running}>
        <legend className="small muted" style={{ marginBottom: 6 }}>{t.import.fileContains}</legend>
        <label className="row" style={{ color: 'var(--ink)', fontSize: 14 }}><input type="radio" name="kind" checked={kind === 'companies'} onChange={() => changeKind('companies')} /> {t.company.title}</label>
        <label className="row" style={{ color: 'var(--ink)', fontSize: 14 }}><input type="radio" name="kind" checked={kind === 'contacts'} onChange={() => changeKind('contacts')} /> {t.contact.title}</label>
      </fieldset>
      <label>{t.import.file}<input type="file" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values" disabled={running} onChange={(e) => pick(e.target.files?.[0])} /></label>
      {fileError && <div className="notice err" role="alert">{fileError}</div>}

      {file && <>
        <div>
          <h2 style={{ marginBottom: 4 }}>{t.import.mapping}</h2>
          <p className="muted small" style={{ margin: 0 }}>{t.import.mappingHelp(file.data.length, file.header.length)}</p>
        </div>
        <div className="tablewrap">
          <table className="list">
            <thead><tr><th>{t.import.crmField}</th><th>{t.import.fileColumn}</th><th>{t.import.example}</th></tr></thead>
            <tbody>
              {fieldsOf(kind).map((f) => (
                <tr key={f}>
                  <td>{fieldLabel(t, kind, f, custom[kind])}{(kind === 'companies' && f === 'name') ? ' *' : ''}</td>
                  <td style={{ padding: '3px 8px' }}>
                    <select value={map[f] ?? ''} disabled={running} aria-label={fieldLabel(t, kind, f, custom[kind])} style={{ width: '100%', padding: '3px 6px' }}
                      onChange={(e) => {
                        const v = e.target.value === '' ? undefined : Number(e.target.value);
                        const next = { ...map }; delete next[f];
                        if (v !== undefined) { for (const k of Object.keys(next)) if (next[k] === v) delete next[k]; next[f] = v; }
                        setMap(next);
                      }}>
                      <option value="">{t.import.skip}</option>
                      {file.header.map((h, i) => <option key={i} value={i}>{h}</option>)}
                    </select>
                  </td>
                  <td className="muted" title={sample(map[f])}>{sample(map[f])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {missingRequired && <div className="notice err" role="alert">{kind === 'companies' ? t.import.noNameColumn : t.import.noContactColumn}</div>}
        <div className="row">
          <button type="button" className="btn-primary" disabled={running || missingRequired} onClick={start}>
            {running ? t.import.submitting : t.import.importRows(file.data.length)}
          </button>
          {running && <button type="button" className="btn" onClick={() => { cancel.current = true; }}>{t.import.cancel}</button>}
        </div>
      </>}

      {run.phase !== 'idle' && run.total > 0 && (
        <div>
          <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${pct}%` }} /></div>
          <div className="muted small" style={{ marginTop: 6 }}>{t.import.progress(run.done, run.total)} · {summary}</div>
        </div>
      )}
      {run.phase === 'done' && <div className="notice ok" role="status">{run.message ? `${run.message} ` : ''}{summary}</div>}
      {run.phase === 'error' && <div className="notice err" role="alert">{run.message}</div>}
    </div>
  );
}
