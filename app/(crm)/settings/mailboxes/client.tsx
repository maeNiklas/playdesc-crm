'use client';

import { useState, useTransition } from 'react';
import { useI18n } from '@/app/components/I18n';
import { disconnectMailbox, setSyncEnabled, syncNow } from '../../mail-actions';

export function SyncAll() {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  const [note, setNote] = useState<{ ok?: string; error?: string } | null>(null);
  return (
    <div className="row">
      {note?.ok && <span className="small" style={{ color: 'var(--ok-ink)' }}>{note.ok}</span>}
      {note?.error && <span className="small" style={{ color: 'var(--danger)' }}>{note.error}</span>}
      <button type="button" className="btn-primary" disabled={pending} onClick={() => start(async () => setNote(await syncNow()))}>
        {pending ? t.mail.syncing : t.mail.syncAll}
      </button>
    </div>
  );
}

export function MailboxRow(p: { id: string; address: string; provider: string; lastSync: string; count: number; enabled: boolean; error: string | null }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  const [note, setNote] = useState<string | null>(null);
  return (
    <tr>
      <td><span className="name">{p.address}</span></td>
      <td className="muted">{p.provider}</td>
      <td className="muted">{p.lastSync}</td>
      <td className="num">{p.count}</td>
      <td title={p.error ?? note ?? ''}>
        {p.error ? <span className="chip lost">{t.mail.error}</span> : p.enabled ? <span className="chip won">{t.mail.active}</span> : <span className="chip">{t.mail.paused}</span>}
        {note && <span className="muted small" style={{ marginLeft: 6 }}>{note}</span>}
      </td>
      <td className="num">
        <span className="row" style={{ justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
          <button type="button" className="btn btn-sm" disabled={pending || !p.enabled}
            onClick={() => start(async () => { const r = await syncNow(p.id); setNote(r.ok ?? r.error ?? null); })}>{pending ? t.mail.syncing : t.mail.syncNow}</button>
          <button type="button" className="btn btn-sm" disabled={pending} onClick={() => start(() => setSyncEnabled(p.id, !p.enabled))}>{p.enabled ? t.mail.pause : t.mail.resume}</button>
          <button type="button" className="linkbtn" disabled={pending}
            onClick={() => { if (confirm(t.mail.confirmDisconnect(p.address))) start(() => disconnectMailbox(p.id)); }}>{t.mail.disconnect}</button>
        </span>
      </td>
    </tr>
  );
}
