'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdmin, requireMember } from '@/lib/auth';
import { encrypt, hint } from '@/lib/crypto';
import { i18n } from '@/lib/locale';
import { findAction, type Area } from '@/lib/linkup/catalog';
import { getLinkup, linkupClient, type LinkupAccount } from '@/lib/linkup/client';
import { emailOf, rowsOf, toCompany, toPerson, type LinkedInPerson } from '@/lib/linkup/normalize';
import { normalizeDomain } from '@/lib/normalize';
import { personName } from '@/lib/format';

export type LinkupResult<T = unknown> = { ok?: string; error?: string; data?: T };

const uuid = z.string().uuid();
const msg = (e: unknown) => String((e as Error)?.message ?? e);
/** Citerat värde för PostgREST-filter (or=...). */
const q = (v: string) => `"${v.replace(/["\\]/g, '')}"`;

async function linkupOrError() {
  const l = await getLinkup();
  if (!l) throw new Error((await i18n()).t.linkup.notConnected);
  return l;
}

/* ---------------- Inställningar (admin) ---------------- */

export async function saveLinkupKey(_: unknown, f: FormData): Promise<LinkupResult> {
  const { db, me } = await requireAdmin();
  const { t } = await i18n();
  const key = String(f.get('api_key') ?? '').trim();
  if (key.length < 10) return { error: t.linkup.keyMissing };
  let accounts: LinkupAccount[];
  try { accounts = await linkupClient(key).listAccounts(); } catch (e) { return { error: t.linkup.keyRejected(msg(e)) }; }
  const { data: prev } = await db.from('integrations').select('config').eq('provider', 'linkupapi').maybeSingle();
  const prevAccount = (prev?.config as any)?.accountId;
  const accountId = accounts.some((a) => a.id === prevAccount) ? prevAccount : accounts.find((a) => a.platform === 'linkedin')?.id ?? accounts[0]?.id ?? null;
  const { error } = await db.from('integrations').upsert({
    provider: 'linkupapi', secret_enc: encrypt(key), secret_hint: hint(key), config: { accountId },
    last_error: null, connected_by: me.email, updated_at: new Date().toISOString(),
  });
  if (error) return { error: error.message };
  revalidatePath('/settings'); revalidatePath('/linkup');
  return { ok: t.linkup.connected(accounts.length) };
}

export async function removeLinkup() {
  const { db } = await requireAdmin();
  await db.from('integrations').delete().eq('provider', 'linkupapi');
  revalidatePath('/settings'); revalidatePath('/linkup');
}

export async function setLinkupAccount(accountId: string) {
  const { db } = await requireAdmin();
  const { data } = await db.from('integrations').select('config').eq('provider', 'linkupapi').maybeSingle();
  if (!data) return;
  await db.from('integrations').update({ config: { ...(data.config as object), accountId: accountId || null } }).eq('provider', 'linkupapi');
  revalidatePath('/settings'); revalidatePath('/linkup');
}

/* ---------------- Utforskaren: alla funktioner ---------------- */

export async function runLinkup(area: string, action: string, accountId: string | null, paramsJson: string): Promise<LinkupResult> {
  await requireMember();
  const { t } = await i18n();
  const found = findAction(area, action);
  if (!found?.action) return { error: t.linkup.unknownAction };
  let params: Record<string, unknown>;
  try {
    params = paramsJson.trim() ? JSON.parse(paramsJson) : {};
    if (!params || typeof params !== 'object' || Array.isArray(params)) throw new Error();
  } catch { return { error: t.linkup.badJson }; }
  try {
    const l = await linkupOrError();
    return { data: await l.call(area as Area, action, params, accountId) };
  } catch (e) { return { error: msg(e) }; }
}

/** Lägger till personer/bolag från ett sökresultat i CRM:et. Dubbletter (LinkedIn-URL, e-post, domän, namn) hoppas över. */
export async function importFromLinkup(kind: 'people' | 'companies', rows: unknown[]): Promise<LinkupResult> {
  const { db, me } = await requireMember();
  const { t } = await i18n();
  const list = Array.isArray(rows) ? rows.slice(0, 200) : [];
  let created = 0;
  if (kind === 'companies') {
    for (const r of list) {
      const c = toCompany(r);
      if (!c.name) continue;
      const domain = normalizeDomain(c.domain ?? c.website);
      const dup = await db.from('companies').select('id').or(
        [`name.ilike.${q(c.name)}`, domain ? `domain.eq.${q(domain)}` : null, c.linkedin_url ? `linkedin_url.eq.${q(c.linkedin_url)}` : null].filter(Boolean).join(','),
      ).limit(1);
      if (dup.data?.length) continue;
      const { error } = await db.from('companies').insert({
        name: c.name, domain, industry: c.industry, employees: c.employees, city: c.city, country: c.country,
        linkedin_url: c.linkedin_url, notes: c.description, owner_email: me.email, created_by: me.email,
      });
      if (!error) created++;
    }
    revalidatePath('/companies');
  } else {
    for (const r of list) {
      if (await addPerson(db, me.email, toPerson(r), null)) created++;
    }
    revalidatePath('/contacts');
  }
  return { ok: t.linkup.imported(created, list.length - created) };
}

async function addPerson(db: any, owner: string, p: LinkedInPerson, companyId: string | null) {
  if (!p.first_name && !p.last_name && !p.email) return false;
  const or = [p.linkedin_url ? `linkedin_url.eq.${q(p.linkedin_url)}` : null, p.email ? `email.eq.${q(p.email.toLowerCase())}` : null].filter(Boolean).join(',');
  if (or) {
    const dup = await db.from('contacts').select('id').or(or).limit(1);
    if (dup.data?.length) return false;
  }
  let company_id = companyId;
  if (!company_id && p.company) {
    const { data: c } = await db.from('companies').select('id').ilike('name', p.company.replace(/[%_]/g, '')).limit(1).maybeSingle();
    company_id = c?.id ?? null;
  }
  const { error } = await db.from('contacts').insert({
    first_name: p.first_name, last_name: p.last_name, title: p.title, email: p.email?.toLowerCase() ?? null,
    linkedin_url: p.linkedin_url, company_id, owner_email: owner, created_by: owner,
  });
  return !error;
}

/* ---------------- Bolag ---------------- */

export async function enrichCompany(id: string): Promise<LinkupResult> {
  const { db } = await requireMember();
  const { t } = await i18n();
  const { data: c } = await db.from('companies').select('*').eq('id', uuid.parse(id)).maybeSingle();
  if (!c) return { error: t.notFound.title };
  if (!c.domain && !c.linkedin_url) return { error: t.linkup.needDomain };
  try {
    const l = await linkupOrError();
    const d = await l.call('enrich', 'enrich_company', c.domain ? { company_domain: c.domain } : { company_url: c.linkedin_url });
    const e = toCompany(d.company ?? d);
    const patch: Record<string, unknown> = {};
    const fill = (k: string, v: unknown) => { if ((c[k] === null || c[k] === '') && v !== null && v !== undefined && v !== '') patch[k] = v; };
    fill('industry', e.industry); fill('employees', e.employees); fill('city', e.city); fill('country', e.country);
    fill('phone', e.phone); fill('linkedin_url', e.linkedin_url); fill('domain', normalizeDomain(e.domain ?? e.website));
    fill('notes', e.description);
    if (Object.keys(patch).length) await db.from('companies').update(patch).eq('id', c.id);
    revalidatePath(`/companies/${c.id}`);
    return { ok: Object.keys(patch).length ? t.linkup.filled(Object.keys(patch).length) : t.linkup.nothingNew };
  } catch (e) { return { error: msg(e) }; }
}

/** Personer på bolaget enligt LinkedIn. Med LinkedIn-URL används extract_employees, annars personsök på bolagsnamnet. */
export async function findPeople(companyId: string, title: string): Promise<LinkupResult<LinkedInPerson[]>> {
  const { db } = await requireMember();
  const { data: c } = await db.from('companies').select('id, name, linkedin_url').eq('id', uuid.parse(companyId)).maybeSingle();
  if (!c) return { error: (await i18n()).t.notFound.title };
  try {
    const l = await linkupOrError();
    const d = c.linkedin_url && !title.trim()
      ? await l.call('enrich', 'extract_employees', { company_url: c.linkedin_url, limit: 25 })
      : await l.call('profiles', 'search_people', { current_company: c.linkedin_url ? undefined : c.name, company_url: c.linkedin_url ?? undefined, title: title.trim() || undefined, limit: 25 });
    return { data: rowsOf(d).map(toPerson).filter((p) => p.name !== 'Unknown' || p.linkedin_url) };
  } catch (e) { return { error: msg(e) }; }
}

export async function addPeopleToCompany(companyId: string, people: LinkedInPerson[]): Promise<LinkupResult> {
  const { db, me } = await requireMember();
  const { t } = await i18n();
  const id = uuid.parse(companyId);
  let created = 0;
  for (const p of people.slice(0, 50)) if (await addPerson(db, me.email, p, id)) created++;
  revalidatePath(`/companies/${id}`); revalidatePath('/contacts');
  return { ok: t.linkup.imported(created, people.length - created) };
}

/* ---------------- Kontakter ---------------- */

async function loadContact(id: string) {
  const { db, me } = await requireMember();
  const { data } = await db.from('contacts').select('*, companies(id, name, domain)').eq('id', uuid.parse(id)).maybeSingle();
  return { db, me, c: data as any };
}

async function logLinkedIn(db: any, me: string, c: any, subject: string, body: string | null) {
  await db.from('activities').insert({ type: 'linkedin', subject, body, contact_id: c.id, company_id: c.company_id, author_email: me });
  revalidatePath(`/contacts/${c.id}`);
  if (c.company_id) revalidatePath(`/companies/${c.company_id}`);
}

export async function enrichContact(id: string): Promise<LinkupResult> {
  const { db, c } = await loadContact(id);
  const { t } = await i18n();
  if (!c) return { error: t.notFound.title };
  try {
    const l = await linkupOrError();
    let d: any;
    if (c.linkedin_url) d = await l.call('profiles', 'get', { profile_url: c.linkedin_url });
    else {
      if (!c.first_name || !c.last_name || !c.companies?.name) return { error: t.linkup.needNameCompany };
      d = await l.call('enrich', 'enrich_person', { first_name: c.first_name, last_name: c.last_name, company_name: c.companies.name });
    }
    const p = toPerson(d.profile ?? d.person ?? d);
    const patch: Record<string, unknown> = {};
    const fill = (k: string, v: unknown) => { if ((c[k] === null || c[k] === '') && v) patch[k] = v; };
    fill('linkedin_url', p.linkedin_url); fill('title', p.title); fill('first_name', p.first_name); fill('last_name', p.last_name);
    if (p.email && !c.email) {
      const dup = await db.from('contacts').select('id').eq('email', p.email.toLowerCase()).limit(1);
      if (!dup.data?.length) patch.email = p.email.toLowerCase();
    }
    if (Object.keys(patch).length) await db.from('contacts').update(patch).eq('id', c.id);
    revalidatePath(`/contacts/${c.id}`);
    return { ok: Object.keys(patch).length ? t.linkup.filled(Object.keys(patch).length) : t.linkup.nothingNew };
  } catch (e) { return { error: msg(e) }; }
}

export async function findContactEmail(id: string): Promise<LinkupResult> {
  const { db, c } = await loadContact(id);
  const { t } = await i18n();
  if (!c) return { error: t.notFound.title };
  try {
    const l = await linkupOrError();
    const params = c.linkedin_url ? { linkedin_url: c.linkedin_url }
      : c.first_name && c.last_name && (c.companies?.domain || c.companies?.name)
        ? { first_name: c.first_name, last_name: c.last_name, ...(c.companies.domain ? { company_domain: c.companies.domain } : { company_name: c.companies.name }) }
        : null;
    if (!params) return { error: t.linkup.needNameCompany };
    const { email, status } = emailOf(await l.call('enrich', 'find_email', params));
    if (!email) return { ok: t.linkup.noEmail };
    if (!c.email) {
      const dup = await db.from('contacts').select('id').eq('email', email.toLowerCase()).limit(1);
      if (!dup.data?.length) await db.from('contacts').update({ email: email.toLowerCase() }).eq('id', c.id);
    }
    revalidatePath(`/contacts/${c.id}`);
    return { ok: t.linkup.emailFound(email, status) };
  } catch (e) { return { error: msg(e) }; }
}

export async function validateContactEmail(id: string): Promise<LinkupResult> {
  const { c } = await loadContact(id);
  const { t } = await i18n();
  if (!c?.email) return { error: t.linkup.noEmailToCheck };
  try {
    const l = await linkupOrError();
    const { status } = emailOf(await l.call('enrich', 'validate_email', { email: c.email }));
    return { ok: t.linkup.emailStatus(c.email, status ?? '?') };
  } catch (e) { return { error: msg(e) }; }
}

export async function linkedinProfile(id: string): Promise<LinkupResult<Record<string, unknown>>> {
  const { c } = await loadContact(id);
  const { t } = await i18n();
  if (!c?.linkedin_url) return { error: t.linkup.needLinkedIn };
  try {
    const l = await linkupOrError();
    const d = await l.call('profiles', 'get', { profile_url: c.linkedin_url });
    return { data: (d.profile ?? d) as Record<string, unknown> };
  } catch (e) { return { error: msg(e) }; }
}

export async function linkedinInvite(id: string, note: string): Promise<LinkupResult> {
  const { db, me, c } = await loadContact(id);
  const { t } = await i18n();
  if (!c?.linkedin_url) return { error: t.linkup.needLinkedIn };
  try {
    const l = await linkupOrError();
    await l.call('network', 'invite', { profile_url: c.linkedin_url, message: note.trim().slice(0, 300) || undefined });
    await logLinkedIn(db, me.email, c, t.linkup.inviteLogged, note.trim() || null);
    return { ok: t.linkup.inviteSent(personName(c)) };
  } catch (e) { return { error: msg(e) }; }
}

export async function linkedinMessage(id: string, text: string): Promise<LinkupResult> {
  const { db, me, c } = await loadContact(id);
  const { t } = await i18n();
  if (!c?.linkedin_url) return { error: t.linkup.needLinkedIn };
  if (!text.trim()) return { error: t.linkup.emptyMessage };
  try {
    const l = await linkupOrError();
    await l.call('messages', 'send', { profile_url: c.linkedin_url, message_text: text.trim() });
    await logLinkedIn(db, me.email, c, t.linkup.messageLogged, text.trim());
    return { ok: t.linkup.messageSent(personName(c)) };
  } catch (e) { return { error: msg(e) }; }
}

/** Hämtar LinkedIn-konversationen med kontakten. */
export async function linkedinConversation(id: string): Promise<LinkupResult<{ from: string; text: string; at: string | null }[]>> {
  const { c } = await loadContact(id);
  const { t } = await i18n();
  if (!c?.linkedin_url) return { error: t.linkup.needLinkedIn };
  try {
    const l = await linkupOrError();
    const d = await l.call('messages', 'get_conversation', { profile_url: c.linkedin_url, count: 20 });
    const rows = rowsOf(d.messages ?? d);
    return {
      data: rows.map((m: any) => ({
        from: String(m.sender_name ?? m.sender?.name ?? m.from ?? m.author ?? ''),
        text: String(m.text ?? m.message_text ?? m.body ?? m.content ?? ''),
        at: m.created_at ?? m.sent_at ?? m.timestamp ?? m.date ?? null,
      })).filter((m) => m.text),
    };
  } catch (e) { return { error: msg(e) }; }
}
