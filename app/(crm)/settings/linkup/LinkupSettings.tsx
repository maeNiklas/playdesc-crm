'use client';

import { useTransition } from 'react';
import { ActionForm } from '@/app/components/ActionForm';
import { useI18n } from '@/app/components/I18n';
import type { LinkupAccount } from '@/lib/linkup/client';
import { removeLinkup, saveLinkupKey, setLinkupAccount } from '../../linkup-actions';

type Props = {
  connected: { hint: string | null; by: string | null; accountId: string | null; lastError: string | null; credits: number | null; accounts: LinkupAccount[]; error: string | null } | null;
};

export function LinkupSettings({ connected }: Props) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  return (
    <section className="card">
      <h2>{t.linkup.settingsTitle}</h2>
      <p className="muted small">{t.linkup.settingsHelp}</p>
      {connected && (
        <div className="form" style={{ marginBottom: 14 }}>
          <div className="notice ok">{t.linkup.connectedAs(connected.hint ?? '…', connected.by ?? '')}</div>
          {connected.error && <div className="notice err">{connected.error}</div>}
          <label>{t.linkup.defaultAccount}
            <select defaultValue={connected.accountId ?? ''} disabled={pending} onChange={(e) => { const v = e.target.value; start(() => setLinkupAccount(v)); }}>
              <option value="">{connected.accounts.length ? t.common.none : t.linkup.noAccounts}</option>
              {connected.accounts.map((a) => <option key={a.id} value={a.id}>{a.name} · {a.platform}{a.status ? ` · ${a.status}` : ''}</option>)}
            </select>
          </label>
          {connected.credits !== null && <div className="small"><span className="muted">{t.linkup.credits}:</span> {connected.credits}</div>}
          {connected.lastError && <div className="small"><span className="muted">{t.linkup.lastError}:</span> {connected.lastError}</div>}
          <div className="row">
            <button type="button" className="btn-danger btn-sm" disabled={pending}
              onClick={() => { if (confirm(t.linkup.confirmDisconnect)) start(() => removeLinkup()); }}>{t.linkup.disconnect}</button>
          </div>
        </div>
      )}
      <ActionForm action={saveLinkupKey} resetOnOk submit={connected ? t.linkup.replaceKey : t.linkup.saveKey}>
        <label>{t.linkup.apiKey}<input type="password" name="api_key" autoComplete="off" required /></label>
      </ActionForm>
    </section>
  );
}
