'use client';

import { useState, useTransition } from 'react';
import { useI18n } from '@/app/components/I18n';
import type { LinkedInPerson } from '@/lib/linkup/normalize';
import {
  addPeopleToCompany, enrichCompany, enrichContact, findContactEmail, findPeople, linkedinConversation,
  linkedinInvite, linkedinMessage, linkedinProfile, validateContactEmail, type LinkupResult,
} from '../linkup-actions';

function Notice({ r }: { r: LinkupResult | null }) {
  if (!r) return null;
  if (r.error) return <div className="notice err" role="alert">{r.error}</div>;
  if (r.ok) return <div className="notice ok" role="status">{r.ok}</div>;
  return null;
}

/** LinkedIn & berikning på ett bolag: fyll i tomma fält och hitta personer att lägga till som kontakter. */
export function CompanyLinkup({ companyId }: { companyId: string }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  const [note, setNote] = useState<LinkupResult | null>(null);
  const [title, setTitle] = useState('');
  const [people, setPeople] = useState<LinkedInPerson[] | null>(null);
  const [picked, setPicked] = useState<Set<number>>(new Set());

  const go = (fn: () => Promise<LinkupResult>) => start(async () => setNote(await fn()));
  return (
    <section className="card">
      <h2>{t.linkup.panel}</h2>
      <div className="form">
        <div className="row">
          <button type="button" className="btn" disabled={pending} onClick={() => go(() => enrichCompany(companyId))}>{pending ? t.linkup.enriching : t.linkup.enrich}</button>
        </div>
        <div className="row">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t.linkup.titleFilter} aria-label={t.linkup.titleFilter} style={{ flex: 1 }} />
          <button type="button" className="btn" disabled={pending} onClick={() => start(async () => {
            setNote(null); setPicked(new Set());
            const r = await findPeople(companyId, title);
            if (r.error) { setNote(r); setPeople(null); } else setPeople(r.data ?? []);
          })}>{pending ? t.linkup.searching : t.linkup.findPeople}</button>
        </div>
        <Notice r={note} />
        {people && (people.length === 0 ? <p className="muted small" style={{ margin: 0 }}>{t.linkup.noPeople}</p> : <>
          <label className="row small" style={{ color: 'var(--ink)' }}>
            <input type="checkbox" checked={picked.size === people.length} onChange={(e) => setPicked(e.target.checked ? new Set(people.map((_, i) => i)) : new Set())} />
            {t.linkup.selectAll}
          </label>
          <div style={{ maxHeight: 320, overflow: 'auto' }}>
            {people.map((p, i) => (
              <label key={i} className="task" style={{ cursor: 'pointer', fontWeight: 400, color: 'var(--ink)' }}>
                <input type="checkbox" checked={picked.has(i)} onChange={(e) => { const n = new Set(picked); if (e.target.checked) n.add(i); else n.delete(i); setPicked(n); }} />
                <div className="t-main">
                  <div className="t-title">{p.name}</div>
                  <div className="t-meta">{p.title && <span>{p.title}</span>}{p.location && <span>{p.location}</span>}
                    {p.linkedin_url && <a href={p.linkedin_url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>LinkedIn</a>}</div>
                </div>
              </label>
            ))}
          </div>
          <div className="row">
            <button type="button" className="btn-primary" disabled={pending || !picked.size}
              onClick={() => go(async () => { const r = await addPeopleToCompany(companyId, people.filter((_, i) => picked.has(i))); setPicked(new Set()); return r; })}>
              {t.linkup.addSelected(picked.size)}
            </button>
          </div>
        </>)}
      </div>
    </section>
  );
}

/** LinkedIn & berikning på en kontakt: berika, hitta/verifiera e-post, kontaktförfrågan, meddelande och konversation. */
export function ContactLinkup({ contactId, hasLinkedIn, hasEmail }: { contactId: string; hasLinkedIn: boolean; hasEmail: boolean }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  const [note, setNote] = useState<LinkupResult | null>(null);
  const [mode, setMode] = useState<'' | 'invite' | 'message'>('');
  const [text, setText] = useState('');
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null);
  const [convo, setConvo] = useState<{ from: string; text: string; at: string | null }[] | null>(null);
  const { f } = useI18n();

  const go = (fn: () => Promise<LinkupResult>) => start(async () => setNote(await fn()));
  const summary = profile ? ['headline', 'location', 'summary', 'about', 'connection_degree', 'network_distance', 'follower_count', 'connections_count']
    .map((k) => [k, profile[k]] as const).filter(([, v]) => v !== undefined && v !== null && typeof v !== 'object') : [];

  return (
    <section className="card">
      <h2>{t.linkup.panel}</h2>
      <div className="form">
        <div className="row">
          <button type="button" className="btn" disabled={pending} onClick={() => go(() => enrichContact(contactId))}>{t.linkup.enrich}</button>
          <button type="button" className="btn" disabled={pending} onClick={() => go(() => findContactEmail(contactId))}>{t.linkup.findEmail}</button>
          {hasEmail && <button type="button" className="btn" disabled={pending} onClick={() => go(() => validateContactEmail(contactId))}>{t.linkup.validateEmail}</button>}
        </div>
        {hasLinkedIn && (
          <div className="row">
            <button type="button" className="btn" disabled={pending} onClick={() => start(async () => {
              const r = await linkedinProfile(contactId); if (r.error) setNote(r); else { setNote(null); setProfile(r.data ?? {}); }
            })}>{t.linkup.viewProfile}</button>
            <button type="button" className="btn" aria-pressed={mode === 'invite'} onClick={() => { setMode(mode === 'invite' ? '' : 'invite'); setText(''); }}>{t.linkup.connect}</button>
            <button type="button" className="btn" aria-pressed={mode === 'message'} onClick={() => { setMode(mode === 'message' ? '' : 'message'); setText(''); }}>{t.linkup.message}</button>
            <button type="button" className="btn" disabled={pending} onClick={() => start(async () => {
              const r = await linkedinConversation(contactId); if (r.error) setNote(r); else { setNote(null); setConvo(r.data ?? []); }
            })}>{t.linkup.conversation}</button>
          </div>
        )}
        {mode && (
          <>
            <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={mode === 'invite' ? 300 : 8000}
              placeholder={mode === 'invite' ? t.linkup.notePlaceholder : t.linkup.messagePlaceholder} aria-label={mode === 'invite' ? t.linkup.connect : t.linkup.message} />
            <div className="row">
              <button type="button" className="btn-primary" disabled={pending || (mode === 'message' && !text.trim())} onClick={() => {
                if (!confirm(t.linkup.confirmSend)) return;
                go(async () => { const r = mode === 'invite' ? await linkedinInvite(contactId, text) : await linkedinMessage(contactId, text); if (r.ok) { setMode(''); setText(''); } return r; });
              }}>{mode === 'invite' ? t.linkup.sendInvite : t.linkup.send}</button>
              {mode === 'invite' && <span className="muted small">{text.length}/300</span>}
            </div>
          </>
        )}
        <Notice r={note} />
        {profile && (
          <dl className="props">
            {summary.map(([k, v]) => <div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd>{String(v)}</dd></div>)}
            {!summary.length && <dd className="muted">{JSON.stringify(profile).slice(0, 400)}</dd>}
          </dl>
        )}
        {convo && (convo.length === 0 ? <p className="muted small" style={{ margin: 0 }}>{t.linkup.noMessages}</p> : (
          <div className="timeline" style={{ maxHeight: 320, overflow: 'auto' }}>
            {convo.map((m, i) => (
              <div key={i} className="tl-item" style={{ gridTemplateColumns: '1fr' }}>
                <div><div className="tl-head"><strong>{m.from || '–'}</strong>{m.at && <span className="muted small">{f.dateTime(m.at)}</span>}</div><div className="tl-body">{m.text}</div></div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
