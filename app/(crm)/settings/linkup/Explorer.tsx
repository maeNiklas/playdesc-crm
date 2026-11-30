'use client';

import { useMemo, useState, useTransition } from 'react';
import { useI18n } from '@/app/components/I18n';
import { AREAS } from '@/lib/linkup/catalog';
import { rowsOf } from '@/lib/linkup/normalize';
import type { LinkupAccount } from '@/lib/linkup/client';
import { importFromLinkup, runLinkup } from '../../linkup-actions';

const PEOPLE_ACTIONS = new Set(['search_people', 'extract_employees', 'list_connections', 'get_viewers', 'recommendations', 'list_followers', 'list_following', 'get_group_members', 'search_candidates']);
const COMPANY_ACTIONS = new Set(['search_companies', 'search_companies_nav']);

/** Kör valfri LinkupAPI-funktion: välj område, funktion, konto och parametrar. */
export function Explorer({ accounts, defaultAccount }: { accounts: LinkupAccount[]; defaultAccount: string | null }) {
  const { t } = useI18n();
  const [area, setArea] = useState(AREAS[0]!.area);
  const areaDef = AREAS.find((a) => a.area === area)!;
  const [action, setAction] = useState(areaDef.actions[0]!.name);
  const actionDef = areaDef.actions.find((a) => a.name === action) ?? areaDef.actions[0]!;
  const [account, setAccount] = useState(defaultAccount ?? accounts[0]?.id ?? '');
  const [params, setParams] = useState(JSON.stringify(actionDef.params, null, 2));
  const [result, setResult] = useState<{ data?: unknown; error?: string } | null>(null);
  const [note, setNote] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();

  function pickArea(a: string) {
    const def = AREAS.find((x) => x.area === a)!;
    setArea(def.area); setAction(def.actions[0]!.name); setParams(JSON.stringify(def.actions[0]!.params, null, 2)); setResult(null);
  }
  function pickAction(n: string) {
    const def = areaDef.actions.find((x) => x.name === n)!;
    setAction(n); setParams(JSON.stringify(def.params, null, 2)); setResult(null);
  }
  function run() {
    if (actionDef.writes && !confirm(t.linkup.writesWarning)) return;
    setNote(null);
    start(async () => setResult(await runLinkup(area, action, areaDef.account ? account : null, params)));
  }

  const rows = useMemo(() => (result?.data ? rowsOf(result.data) : []), [result]);
  const kind = PEOPLE_ACTIONS.has(action) ? 'people' : COMPANY_ACTIONS.has(action) ? 'companies' : null;
  const cols = useMemo(() => {
    const keys = new Set<string>();
    for (const r of rows.slice(0, 50)) if (r && typeof r === 'object') for (const [k, v] of Object.entries(r)) if (v === null || typeof v !== 'object') keys.add(k);
    return [...keys].slice(0, 8);
  }, [rows]);

  return (
    <div className="cols" style={{ marginTop: 0, gridTemplateColumns: 'minmax(0, 380px) minmax(0, 1fr)' }}>
      <section className="card form">
        <label>{t.linkup.area}
          <select value={area} onChange={(e) => pickArea(e.target.value)}>
            {AREAS.map((a) => <option key={a.area} value={a.area}>{a.label}</option>)}
          </select>
        </label>
        <label>{t.linkup.action}
          <select value={action} onChange={(e) => pickAction(e.target.value)}>
            {areaDef.actions.map((a) => <option key={a.name} value={a.name}>{a.name}{a.writes ? ' ✎' : ''}</option>)}
          </select>
        </label>
        <p className="muted small" style={{ margin: 0 }}>{actionDef.desc}</p>
        {areaDef.account && (
          <label>{t.linkup.account}
            <select value={account} onChange={(e) => setAccount(e.target.value)}>
              {!accounts.length && <option value="">{t.linkup.noAccounts}</option>}
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name} · {a.platform}{a.status ? ` · ${a.status}` : ''}</option>)}
            </select>
          </label>
        )}
        <label>{t.linkup.params}
          <textarea value={params} onChange={(e) => setParams(e.target.value)} spellCheck={false}
            style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12, minHeight: 220 }} />
        </label>
        <div className="row"><button type="button" className="btn-primary" disabled={pending} onClick={run}>{pending ? t.linkup.running : t.linkup.run}</button></div>
      </section>
      <section className="card" style={{ minWidth: 0 }}>
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
          <h2 style={{ margin: 0 }}>{t.linkup.result}{rows.length ? ` · ${t.linkup.rows(rows.length)}` : ''}</h2>
          {kind && rows.length > 0 && (
            <button type="button" className="btn" disabled={pending}
              onClick={() => start(async () => setNote(await importFromLinkup(kind, rows)))}>
              {kind === 'people' ? t.linkup.addPeople : t.linkup.addCompanies}
            </button>
          )}
        </div>
        {note?.ok && <div className="notice ok" style={{ marginBottom: 10 }}>{note.ok}</div>}
        {note?.error && <div className="notice err" style={{ marginBottom: 10 }}>{note.error}</div>}
        {result?.error && <div className="notice err">{result.error}</div>}
        {rows.length > 0 && cols.length > 0 && (
          <div className="tablewrap" style={{ marginBottom: 12, maxHeight: 420 }}>
            <table className="list">
              <thead><tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
              <tbody>
                {rows.slice(0, 200).map((r: any, i) => (
                  <tr key={i}>{cols.map((c) => {
                    const v = r?.[c];
                    const s = v === null || v === undefined ? '' : String(v);
                    return <td key={c} title={s}>{/^https?:\/\//.test(s) ? <a href={s} target="_blank" rel="noreferrer">{s.replace(/^https?:\/\/(www\.)?/, '')}</a> : s}</td>;
                  })}</tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {result?.data !== undefined && (
          <details open={!rows.length}>
            <summary className="muted small" style={{ cursor: 'pointer' }}>{t.linkup.raw}</summary>
            <pre style={{ fontSize: 12, overflow: 'auto', maxHeight: 480, background: 'var(--panel)', padding: 12, borderRadius: 8, margin: '8px 0 0' }}>
              {JSON.stringify(result.data, null, 2)}
            </pre>
          </details>
        )}
      </section>
    </div>
  );
}
