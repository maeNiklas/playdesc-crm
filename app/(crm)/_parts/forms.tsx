'use client';

import { useState } from 'react';
import { ActionForm } from '@/app/components/ActionForm';
import { useI18n } from '@/app/components/I18n';
import { saveCompany, saveContact, saveDeal } from '../actions';
import { personName } from '@/lib/format';
import type { Member } from '@/lib/auth';
import type { CustomField } from '@/lib/fields';
import { CustomInputs } from './CustomInputs';

type Opt = { id: string; name: string };
type ContactOpt = { id: string; first_name: string | null; last_name: string | null; email: string | null; company_id: string | null };
type Stage = { id: string; name: string; kind: string };

const STATUSES = ['prospect', 'customer', 'partner', 'churned', 'other'];

function OwnerSelect({ members, value }: { members: Member[]; value?: string | null }) {
  const { t } = useI18n();
  return (
    <label>{t.common.owner}
      <select name="owner_email" defaultValue={value ?? ''}>
        <option value="">{t.common.none}</option>
        {members.map((m) => <option key={m.email} value={m.email}>{m.name ?? m.email}</option>)}
      </select>
    </label>
  );
}

function CompanySelect({ companies, value, onChange }: { companies: Opt[]; value: string; onChange?: (v: string) => void }) {
  const { t } = useI18n();
  return (
    <label>{t.common.company}
      <select name="company_id" {...(onChange ? { value, onChange: (e) => onChange(e.target.value) } : { defaultValue: value })}>
        <option value="">{t.common.none}</option>
        {companies.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
    </label>
  );
}

export function CompanyForm({ c, members, me, fields = [] }: { c?: Record<string, any>; members: Member[]; me: string; fields?: CustomField[] }) {
  const { t } = useI18n();
  return (
    <ActionForm action={saveCompany} submit={c ? t.common.save : t.company.create}>
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="fields">
        <label className="wide">{t.company.nameRequired}<input name="name" required defaultValue={c?.name ?? ''} autoFocus={!c} /></label>
        <label>{t.company.domain}<input name="domain" placeholder={t.company.domainPlaceholder} defaultValue={c?.domain ?? ''} /></label>
        <label>{t.company.orgNumber}<input name="org_number" defaultValue={c?.org_number ?? ''} /></label>
        <label>{t.company.status}
          <select name="status" defaultValue={c?.status ?? 'prospect'}>
            {STATUSES.map((v) => <option key={v} value={v}>{t.companyStatus[v]}</option>)}
          </select>
        </label>
        <OwnerSelect members={members} value={c ? c.owner_email : me} />
        <label>{t.company.industry}<input name="industry" defaultValue={c?.industry ?? ''} /></label>
        <label>{t.company.employees}<input name="employees" inputMode="numeric" defaultValue={c?.employees ?? ''} /></label>
        <label>{t.company.city}<input name="city" defaultValue={c?.city ?? ''} /></label>
        <label>{t.company.country}<input name="country" defaultValue={c ? c.country ?? '' : t.company.defaultCountry} /></label>
        <label>{t.common.phone}<input name="phone" type="tel" defaultValue={c?.phone ?? ''} /></label>
        <label>{t.common.linkedin}<input name="linkedin_url" type="url" placeholder="https://linkedin.com/company/…" defaultValue={c?.linkedin_url ?? ''} /></label>
        <CustomInputs fields={fields} values={c?.custom} />
        <label className="wide">{t.common.notes}<textarea name="notes" defaultValue={c?.notes ?? ''} /></label>
      </div>
    </ActionForm>
  );
}

export function ContactForm({ c, members, me, companies, companyId, stay, fields = [] }: {
  c?: Record<string, any>; members: Member[]; me: string; companies: Opt[]; companyId?: string; stay?: boolean; fields?: CustomField[];
}) {
  const { t } = useI18n();
  return (
    <ActionForm action={saveContact} submit={c ? t.common.save : t.contact.create} resetOnOk={stay}>
      {c && <input type="hidden" name="id" value={c.id} />}
      {stay && <input type="hidden" name="stay" value="1" />}
      <div className="fields">
        <label>{t.contact.firstName}<input name="first_name" defaultValue={c?.first_name ?? ''} autoFocus={!c && !stay} /></label>
        <label>{t.contact.lastName}<input name="last_name" defaultValue={c?.last_name ?? ''} /></label>
        <label>{t.common.email}<input name="email" type="email" defaultValue={c?.email ?? ''} /></label>
        <label>{t.common.phone}<input name="phone" type="tel" defaultValue={c?.phone ?? ''} /></label>
        <label>{t.contact.jobTitle}<input name="title" defaultValue={c?.title ?? ''} /></label>
        {companyId && stay ? <input type="hidden" name="company_id" value={companyId} />
          : <CompanySelect companies={companies} value={c?.company_id ?? companyId ?? ''} />}
        {!stay && <>
          <OwnerSelect members={members} value={c ? c.owner_email : me} />
          <label>{t.common.linkedin}<input name="linkedin_url" type="url" defaultValue={c?.linkedin_url ?? ''} /></label>
          <CustomInputs fields={fields} values={c?.custom} />
          <label className="wide">{t.common.notes}<textarea name="notes" defaultValue={c?.notes ?? ''} /></label>
        </>}
      </div>
    </ActionForm>
  );
}

export function DealForm({ d, members, me, companies, contacts, stages, companyId, stay }: {
  d?: Record<string, any>; members: Member[]; me: string; companies: Opt[]; contacts: ContactOpt[]; stages: Stage[];
  companyId?: string; stay?: boolean;
}) {
  const { t } = useI18n();
  const [company, setCompany] = useState<string>(d?.company_id ?? companyId ?? '');
  const [stage, setStage] = useState<string>(d?.stage_id ?? stages[0]?.id ?? '');
  const lost = stages.find((s) => s.id === stage)?.kind === 'lost';
  const people = company ? contacts.filter((c) => c.company_id === company) : contacts;
  return (
    <ActionForm action={saveDeal} submit={d ? t.common.save : t.deal.create} resetOnOk={stay}>
      {d && <input type="hidden" name="id" value={d.id} />}
      {stay && <input type="hidden" name="stay" value="1" />}
      <div className="fields">
        <label className="wide">{t.deal.nameRequired}<input name="name" required defaultValue={d?.name ?? ''} placeholder={t.deal.namePlaceholder} autoFocus={!d && !stay} /></label>
        <label>{t.deal.stage}
          <select name="stage_id" value={stage} onChange={(e) => setStage(e.target.value)}>
            {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label>{t.deal.amount}<input name="amount" inputMode="decimal" defaultValue={d?.amount ?? ''} placeholder="0" /></label>
        <label>{t.deal.currency}
          <select name="currency" defaultValue={d?.currency ?? 'SEK'}>
            {['SEK', 'EUR', 'USD', 'NOK', 'DKK', 'GBP'].map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>{t.deal.closeDate}<input name="close_date" type="date" defaultValue={d?.close_date ?? ''} /></label>
        {companyId && stay ? <input type="hidden" name="company_id" value={companyId} />
          : <CompanySelect companies={companies} value={company} onChange={setCompany} />}
        <label>{t.deal.contactPerson}
          <select name="contact_id" defaultValue={d?.contact_id ?? ''} key={company}>
            <option value="">{t.common.none}</option>
            {people.map((c) => <option key={c.id} value={c.id}>{personName(c)}</option>)}
          </select>
        </label>
        <OwnerSelect members={members} value={d ? d.owner_email : me} />
        {lost && <label className="wide">{t.deal.lostReason}<input name="lost_reason" defaultValue={d?.lost_reason ?? ''} /></label>}
        {!stay && <label className="wide">{t.common.notes}<textarea name="notes" defaultValue={d?.notes ?? ''} /></label>}
      </div>
    </ActionForm>
  );
}
