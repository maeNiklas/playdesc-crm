'use client';

import { useState } from 'react';
import { ActionForm } from '@/app/components/ActionForm';
import { saveCompany, saveContact, saveDeal } from '../actions';
import { personName, STATUS_LABEL } from '@/lib/format';
import type { Member } from '@/lib/auth';

type Opt = { id: string; name: string };
type ContactOpt = { id: string; first_name: string | null; last_name: string | null; email: string | null; company_id: string | null };
type Stage = { id: string; name: string; kind: string };

function OwnerSelect({ members, value, name = 'owner_email', label = 'Ägare' }: { members: Member[]; value?: string | null; name?: string; label?: string }) {
  return (
    <label>{label}
      <select name={name} defaultValue={value ?? ''}>
        <option value="">– Ingen –</option>
        {members.map((m) => <option key={m.email} value={m.email}>{m.name ?? m.email}</option>)}
      </select>
    </label>
  );
}

export function CompanyForm({ c, members, me }: { c?: Record<string, any>; members: Member[]; me: string }) {
  return (
    <ActionForm action={saveCompany} submit={c ? 'Spara' : 'Skapa bolag'}>
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="fields">
        <label className="wide">Namn *<input name="name" required defaultValue={c?.name ?? ''} autoFocus={!c} /></label>
        <label>Domän<input name="domain" placeholder="exempel.se" defaultValue={c?.domain ?? ''} /></label>
        <label>Organisationsnummer<input name="org_number" defaultValue={c?.org_number ?? ''} /></label>
        <label>Status
          <select name="status" defaultValue={c?.status ?? 'prospect'}>
            {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <OwnerSelect members={members} value={c ? c.owner_email : me} />
        <label>Bransch<input name="industry" defaultValue={c?.industry ?? ''} /></label>
        <label>Antal anställda<input name="employees" inputMode="numeric" defaultValue={c?.employees ?? ''} /></label>
        <label>Ort<input name="city" defaultValue={c?.city ?? ''} /></label>
        <label>Land<input name="country" defaultValue={c?.country ?? 'Sverige'} /></label>
        <label>Telefon<input name="phone" type="tel" defaultValue={c?.phone ?? ''} /></label>
        <label>LinkedIn<input name="linkedin_url" type="url" placeholder="https://linkedin.com/company/…" defaultValue={c?.linkedin_url ?? ''} /></label>
        <label className="wide">Anteckningar<textarea name="notes" defaultValue={c?.notes ?? ''} /></label>
      </div>
    </ActionForm>
  );
}

export function ContactForm({ c, members, me, companies, companyId, stay }: {
  c?: Record<string, any>; members: Member[]; me: string; companies: Opt[]; companyId?: string; stay?: boolean;
}) {
  return (
    <ActionForm action={saveContact} submit={c ? 'Spara' : 'Skapa kontakt'} resetOnOk={stay}>
      {c && <input type="hidden" name="id" value={c.id} />}
      {stay && <input type="hidden" name="stay" value="1" />}
      <div className="fields">
        <label>Förnamn<input name="first_name" defaultValue={c?.first_name ?? ''} autoFocus={!c && !stay} /></label>
        <label>Efternamn<input name="last_name" defaultValue={c?.last_name ?? ''} /></label>
        <label>E-post<input name="email" type="email" defaultValue={c?.email ?? ''} /></label>
        <label>Telefon<input name="phone" type="tel" defaultValue={c?.phone ?? ''} /></label>
        <label>Titel<input name="title" defaultValue={c?.title ?? ''} /></label>
        {companyId && stay ? <input type="hidden" name="company_id" value={companyId} /> : (
          <label>Bolag
            <select name="company_id" defaultValue={c?.company_id ?? companyId ?? ''}>
              <option value="">– Inget –</option>
              {companies.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </label>
        )}
        {!stay && <>
          <OwnerSelect members={members} value={c ? c.owner_email : me} />
          <label>LinkedIn<input name="linkedin_url" type="url" defaultValue={c?.linkedin_url ?? ''} /></label>
          <label className="wide">Anteckningar<textarea name="notes" defaultValue={c?.notes ?? ''} /></label>
        </>}
      </div>
    </ActionForm>
  );
}

export function DealForm({ d, members, me, companies, contacts, stages, companyId, stay }: {
  d?: Record<string, any>; members: Member[]; me: string; companies: Opt[]; contacts: ContactOpt[]; stages: Stage[];
  companyId?: string; stay?: boolean;
}) {
  const [company, setCompany] = useState<string>(d?.company_id ?? companyId ?? '');
  const [stage, setStage] = useState<string>(d?.stage_id ?? stages[0]?.id ?? '');
  const lost = stages.find((s) => s.id === stage)?.kind === 'lost';
  const people = company ? contacts.filter((c) => c.company_id === company) : contacts;
  return (
    <ActionForm action={saveDeal} submit={d ? 'Spara' : 'Skapa affär'} resetOnOk={stay}>
      {d && <input type="hidden" name="id" value={d.id} />}
      {stay && <input type="hidden" name="stay" value="1" />}
      <div className="fields">
        <label className="wide">Namn *<input name="name" required defaultValue={d?.name ?? ''} placeholder="t.ex. Licens 2027" autoFocus={!d && !stay} /></label>
        <label>Steg
          <select name="stage_id" value={stage} onChange={(e) => setStage(e.target.value)}>
            {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label>Belopp<input name="amount" inputMode="decimal" defaultValue={d?.amount ?? ''} placeholder="0" /></label>
        <label>Valuta
          <select name="currency" defaultValue={d?.currency ?? 'SEK'}>
            {['SEK', 'EUR', 'USD', 'NOK', 'DKK'].map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Förväntat avslut<input name="close_date" type="date" defaultValue={d?.close_date ?? ''} /></label>
        {companyId && stay ? <input type="hidden" name="company_id" value={companyId} /> : (
          <label>Bolag
            <select name="company_id" value={company} onChange={(e) => setCompany(e.target.value)}>
              <option value="">– Inget –</option>
              {companies.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </label>
        )}
        <label>Kontaktperson
          <select name="contact_id" defaultValue={d?.contact_id ?? ''} key={company}>
            <option value="">– Ingen –</option>
            {people.map((c) => <option key={c.id} value={c.id}>{personName(c)}</option>)}
          </select>
        </label>
        <OwnerSelect members={members} value={d ? d.owner_email : me} />
        {lost && <label className="wide">Anledning till förlust<input name="lost_reason" defaultValue={d?.lost_reason ?? ''} /></label>}
        {!stay && <label className="wide">Anteckningar<textarea name="notes" defaultValue={d?.notes ?? ''} /></label>}
      </div>
    </ActionForm>
  );
}
