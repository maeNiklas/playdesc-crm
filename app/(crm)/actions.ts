'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireAdmin, requireMember } from '@/lib/auth';
import { mapHeaders, parseCsv } from '@/lib/csv';
import type { Dict } from '@/lib/i18n';
import { i18n } from '@/lib/locale';
import { clean, normalizeDomain, parseAmount } from '@/lib/normalize';

export type ActionState = { error?: string; ok?: string } | null;

const uuid = z.string().uuid();
const optUuid = (v: FormDataEntryValue | null) => (v && uuid.safeParse(v).success ? String(v) : null);
const optDate = (v: FormDataEntryValue | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) : null);
const optEmail = (v: FormDataEntryValue | null) => clean(v)?.toLowerCase() ?? null;
const str = (f: FormData, k: string) => clean(f.get(k));

function dbError(t: Dict, e: { message: string; code?: string } | null): ActionState {
  if (!e) return null;
  if (e.code === '23505') return { error: t.errors.duplicate };
  if (e.code === '23503') return { error: t.errors.inUse };
  if (e.code === '23514') return { error: t.errors.invalid };
  return { error: e.message };
}

/* ---------------- Bolag ---------------- */

export async function saveCompany(_: ActionState, f: FormData): Promise<ActionState> {
  const { db, me } = await requireMember();
  const { t } = await i18n();
  const id = optUuid(f.get('id'));
  const name = str(f, 'name');
  if (!name) return { error: t.errors.companyName };
  const rawDomain = str(f, 'domain');
  const domain = normalizeDomain(rawDomain);
  if (rawDomain && !domain) return { error: t.errors.domain };
  const employees = str(f, 'employees');
  const row = {
    name, domain,
    org_number: str(f, 'org_number'), industry: str(f, 'industry'),
    employees: employees ? Math.max(0, Math.round(Number(employees.replace(/\s/g, ''))) || 0) : null,
    city: str(f, 'city'), country: str(f, 'country'), phone: str(f, 'phone'), linkedin_url: str(f, 'linkedin_url'),
    owner_email: optEmail(f.get('owner_email')),
    status: str(f, 'status') ?? 'prospect',
    notes: str(f, 'notes'),
  };
  if (id) {
    const { error } = await db.from('companies').update(row).eq('id', id);
    if (error) return dbError(t, error);
    revalidatePath('/companies'); revalidatePath(`/companies/${id}`);
    return { ok: t.common.saved };
  }
  const { data, error } = await db.from('companies').insert({ ...row, created_by: me.email }).select('id').single();
  if (error) return dbError(t, error);
  revalidatePath('/companies');
  redirect(`/companies/${data.id}`);
}

export async function deleteCompany(id: string) {
  const { db } = await requireMember();
  await db.from('companies').delete().eq('id', uuid.parse(id));
  revalidatePath('/companies');
  redirect('/companies');
}

/* ---------------- Kontakter ---------------- */

export async function saveContact(_: ActionState, f: FormData): Promise<ActionState> {
  const { db, me } = await requireMember();
  const { t } = await i18n();
  const id = optUuid(f.get('id'));
  const email = optEmail(f.get('email'));
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: t.errors.email };
  const row = {
    first_name: str(f, 'first_name'), last_name: str(f, 'last_name'), email,
    phone: str(f, 'phone'), title: str(f, 'title'), linkedin_url: str(f, 'linkedin_url'),
    company_id: optUuid(f.get('company_id')),
    owner_email: optEmail(f.get('owner_email')),
    notes: str(f, 'notes'),
  };
  if (!row.first_name && !row.last_name && !row.email) return { error: t.errors.nameOrEmail };
  if (id) {
    const { error } = await db.from('contacts').update(row).eq('id', id);
    if (error) return dbError(t, error);
    revalidatePath('/contacts'); revalidatePath(`/contacts/${id}`);
    if (row.company_id) revalidatePath(`/companies/${row.company_id}`);
    return { ok: t.common.saved };
  }
  const { data, error } = await db.from('contacts').insert({ ...row, created_by: me.email }).select('id').single();
  if (error) return dbError(t, error);
  revalidatePath('/contacts');
  if (f.get('stay') && row.company_id) { revalidatePath(`/companies/${row.company_id}`); return { ok: t.ok.contactAdded }; }
  redirect(`/contacts/${data.id}`);
}

export async function deleteContact(id: string) {
  const { db } = await requireMember();
  await db.from('contacts').delete().eq('id', uuid.parse(id));
  revalidatePath('/contacts');
  redirect('/contacts');
}

/* ---------------- Affärer ---------------- */

export async function saveDeal(_: ActionState, f: FormData): Promise<ActionState> {
  const { db, me } = await requireMember();
  const { t } = await i18n();
  const id = optUuid(f.get('id'));
  const name = str(f, 'name');
  if (!name) return { error: t.errors.dealName };
  const stage_id = optUuid(f.get('stage_id'));
  if (!stage_id) return { error: t.errors.stage };
  const rawAmount = str(f, 'amount');
  const amount = parseAmount(rawAmount);
  if (rawAmount && amount === null) return { error: t.errors.amount };
  const row = {
    name, stage_id, amount,
    currency: (str(f, 'currency') ?? 'SEK').toUpperCase().slice(0, 3),
    close_date: optDate(f.get('close_date')),
    company_id: optUuid(f.get('company_id')),
    contact_id: optUuid(f.get('contact_id')),
    owner_email: optEmail(f.get('owner_email')),
    lost_reason: str(f, 'lost_reason'),
    notes: str(f, 'notes'),
  };
  if (id) {
    const { error } = await db.from('deals').update(row).eq('id', id);
    if (error) return dbError(t, error);
    revalidatePath('/deals'); revalidatePath(`/deals/${id}`); revalidatePath('/');
    return { ok: t.common.saved };
  }
  const { data, error } = await db.from('deals').insert({ ...row, created_by: me.email }).select('id').single();
  if (error) return dbError(t, error);
  revalidatePath('/deals'); revalidatePath('/');
  if (f.get('stay') && row.company_id) { revalidatePath(`/companies/${row.company_id}`); return { ok: t.ok.dealCreated }; }
  redirect(`/deals/${data.id}`);
}

export async function moveDeal(id: string, stageId: string) {
  const { db } = await requireMember();
  const { error } = await db.from('deals').update({ stage_id: uuid.parse(stageId) }).eq('id', uuid.parse(id));
  if (error) throw new Error(error.message);
  revalidatePath('/deals'); revalidatePath(`/deals/${id}`); revalidatePath('/');
}

export async function deleteDeal(id: string) {
  const { db } = await requireMember();
  await db.from('deals').delete().eq('id', uuid.parse(id));
  revalidatePath('/deals'); revalidatePath('/');
  redirect('/deals');
}

/* ---------------- Aktiviteter ---------------- */

const ACTIVITY_TYPES = ['note', 'email', 'call', 'meeting', 'linkedin'] as const;

export async function addActivity(_: ActionState, f: FormData): Promise<ActionState> {
  const { db, me } = await requireMember();
  const { t } = await i18n();
  const type = z.enum(ACTIVITY_TYPES).safeParse(f.get('type'));
  if (!type.success) return { error: t.errors.activityType };
  const body = str(f, 'body');
  const subject = str(f, 'subject');
  if (!body && !subject) return { error: t.errors.activityBody };
  const when = str(f, 'occurred_at');
  const occurred = when ? new Date(when) : new Date();
  if (Number.isNaN(occurred.getTime())) return { error: t.errors.date };
  let company_id = optUuid(f.get('company_id'));
  const contact_id = optUuid(f.get('contact_id'));
  const deal_id = optUuid(f.get('deal_id'));
  // Koppla till bolaget automatiskt så att aktiviteten syns i bolagets historik
  if (!company_id && contact_id) company_id = (await db.from('contacts').select('company_id').eq('id', contact_id).maybeSingle()).data?.company_id ?? null;
  if (!company_id && deal_id) company_id = (await db.from('deals').select('company_id').eq('id', deal_id).maybeSingle()).data?.company_id ?? null;
  const { error } = await db.from('activities').insert({
    type: type.data, subject, body, occurred_at: occurred.toISOString(),
    company_id, contact_id, deal_id, author_email: me.email,
  });
  if (error) return dbError(t, error);
  revalidateRelated({ company_id, contact_id, deal_id });
  return { ok: t.ok.activityLogged };
}

export async function deleteActivity(id: string) {
  const { db } = await requireMember();
  const { data } = await db.from('activities').delete().eq('id', uuid.parse(id)).select('company_id, contact_id, deal_id').maybeSingle();
  if (data) revalidateRelated(data);
}

/* ---------------- Uppgifter ---------------- */

export async function addTask(_: ActionState, f: FormData): Promise<ActionState> {
  const { db, me } = await requireMember();
  const { t } = await i18n();
  const title = str(f, 'title');
  if (!title) return { error: t.errors.taskTitle };
  let company_id = optUuid(f.get('company_id'));
  const contact_id = optUuid(f.get('contact_id'));
  const deal_id = optUuid(f.get('deal_id'));
  if (!company_id && contact_id) company_id = (await db.from('contacts').select('company_id').eq('id', contact_id).maybeSingle()).data?.company_id ?? null;
  if (!company_id && deal_id) company_id = (await db.from('deals').select('company_id').eq('id', deal_id).maybeSingle()).data?.company_id ?? null;
  const { error } = await db.from('tasks').insert({
    title, notes: str(f, 'notes'), due_date: optDate(f.get('due_date')),
    assignee_email: optEmail(f.get('assignee_email')) ?? me.email,
    company_id, contact_id, deal_id, created_by: me.email,
  });
  if (error) return dbError(t, error);
  revalidateRelated({ company_id, contact_id, deal_id });
  return { ok: t.ok.taskCreated };
}

export async function toggleTask(id: string, done: boolean) {
  const { db } = await requireMember();
  const { data } = await db.from('tasks').update({ done_at: done ? new Date().toISOString() : null })
    .eq('id', uuid.parse(id)).select('company_id, contact_id, deal_id').maybeSingle();
  if (data) revalidateRelated(data);
}

export async function deleteTask(id: string) {
  const { db } = await requireMember();
  const { data } = await db.from('tasks').delete().eq('id', uuid.parse(id)).select('company_id, contact_id, deal_id').maybeSingle();
  if (data) revalidateRelated(data);
}

function revalidateRelated(r: { company_id: string | null; contact_id: string | null; deal_id: string | null }) {
  revalidatePath('/'); revalidatePath('/tasks');
  if (r.company_id) revalidatePath(`/companies/${r.company_id}`);
  if (r.contact_id) revalidatePath(`/contacts/${r.contact_id}`);
  if (r.deal_id) revalidatePath(`/deals/${r.deal_id}`);
}

/* ---------------- Inställningar (admin) ---------------- */

export async function addMember(_: ActionState, f: FormData): Promise<ActionState> {
  const { db } = await requireAdmin();
  const { t } = await i18n();
  const email = optEmail(f.get('email'));
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: t.errors.validEmail };
  const role = f.get('role') === 'admin' ? 'admin' : 'user';
  const { error } = await db.from('members').upsert({ email, name: str(f, 'name'), role });
  if (error) return dbError(t, error);
  revalidatePath('/settings');
  return { ok: t.ok.memberAdded(email) };
}

export async function setMemberRole(email: string, role: 'admin' | 'user') {
  const { db, me } = await requireAdmin();
  if (email === me.email) return;
  await db.from('members').update({ role: role === 'admin' ? 'admin' : 'user' }).eq('email', email);
  revalidatePath('/settings');
}

export async function removeMember(email: string) {
  const { db, me } = await requireAdmin();
  if (email === me.email) return;
  await db.from('members').delete().eq('email', email);
  revalidatePath('/settings');
}

export async function saveStage(_: ActionState, f: FormData): Promise<ActionState> {
  const { db } = await requireAdmin();
  const { t } = await i18n();
  const id = optUuid(f.get('id'));
  const name = str(f, 'name');
  if (!name) return { error: t.errors.stageName };
  const probability = Math.min(100, Math.max(0, Math.round(Number(f.get('probability') ?? 0)) || 0));
  const kind = z.enum(['open', 'won', 'lost']).catch('open').parse(f.get('kind'));
  const position = Math.round(Number(f.get('position'))) || 0;
  const row = { name, probability, kind, position };
  const { error } = id ? await db.from('stages').update(row).eq('id', id) : await db.from('stages').insert(row);
  if (error) return dbError(t, error);
  revalidatePath('/settings'); revalidatePath('/deals');
  return { ok: t.ok.stageSaved };
}

export async function deleteStage(id: string): Promise<ActionState> {
  const { db } = await requireAdmin();
  const { t } = await i18n();
  const { count } = await db.from('deals').select('id', { count: 'exact', head: true }).eq('stage_id', uuid.parse(id));
  if (count) return { error: t.errors.stageHasDeals(count) };
  await db.from('stages').delete().eq('id', id);
  revalidatePath('/settings'); revalidatePath('/deals');
  return { ok: t.ok.stageDeleted };
}

/* ---------------- Import ---------------- */

const MAX_ROWS = 5000;

export async function importCsv(_: ActionState, f: FormData): Promise<ActionState> {
  const { db, me } = await requireMember();
  const { t } = await i18n();
  const kind = f.get('kind') === 'contacts' ? 'contacts' : 'companies';
  const file = f.get('file');
  if (!(file instanceof File) || file.size === 0) return { error: t.import.chooseFile };
  if (file.size > 3_500_000) return { error: t.import.tooLarge };
  const rows = parseCsv(await file.text());
  if (rows.length < 2) return { error: t.import.noRows };
  if (rows.length - 1 > MAX_ROWS) return { error: t.import.tooManyRows(MAX_ROWS) };
  const [header, ...data] = rows;
  const cell = (r: string[], i: number | undefined) => (i === undefined ? null : clean(r[i]));

  if (kind === 'companies') {
    const m = mapHeaders(header!, ['name', 'domain', 'org_number', 'industry', 'employees', 'city', 'country', 'phone', 'linkedin_url', 'notes']);
    if (m.name === undefined) return { error: t.import.noNameColumn };
    const { data: existing } = await db.from('companies').select('id, domain, name');
    const byDomain = new Map((existing ?? []).filter((c) => c.domain).map((c) => [c.domain!.toLowerCase(), c.id]));
    const byName = new Map((existing ?? []).map((c) => [c.name.toLowerCase(), c.id]));
    let created = 0, skipped = 0;
    const inserts: Record<string, unknown>[] = [];
    for (const r of data) {
      const name = cell(r, m.name);
      if (!name) { skipped++; continue; }
      const domain = normalizeDomain(cell(r, m.domain));
      if ((domain && byDomain.has(domain)) || byName.has(name.toLowerCase())) { skipped++; continue; }
      const emp = cell(r, m.employees);
      inserts.push({
        name, domain, org_number: cell(r, m.org_number), industry: cell(r, m.industry),
        employees: emp && /^\d+$/.test(emp.replace(/\s/g, '')) ? Number(emp.replace(/\s/g, '')) : null,
        city: cell(r, m.city), country: cell(r, m.country), phone: cell(r, m.phone),
        linkedin_url: cell(r, m.linkedin_url), notes: cell(r, m.notes), owner_email: me.email, created_by: me.email,
      });
      if (domain) byDomain.set(domain, 'new');
      byName.set(name.toLowerCase(), 'new');
    }
    for (let i = 0; i < inserts.length; i += 500) {
      const { error } = await db.from('companies').insert(inserts.slice(i, i + 500));
      if (error) return { error: t.import.abortedCompanies(created, error.message) };
      created += Math.min(500, inserts.length - i);
    }
    revalidatePath('/companies');
    return { ok: t.import.doneCompanies(created, skipped) };
  }

  const m = mapHeaders(header!, ['company', 'first_name', 'last_name', 'email', 'phone', 'title', 'linkedin_url', 'notes', 'name']);
  if (m.email === undefined && m.first_name === undefined && m.name === undefined)
    return { error: t.import.noContactColumn };
  const [{ data: existing }, { data: companies }] = await Promise.all([
    db.from('contacts').select('email').not('email', 'is', null),
    db.from('companies').select('id, name'),
  ]);
  const seen = new Set((existing ?? []).map((c) => c.email!.toLowerCase()));
  const companyByName = new Map((companies ?? []).map((c) => [c.name.toLowerCase(), c.id as string]));
  let created = 0, skipped = 0, newCompanies = 0;
  const inserts: Record<string, unknown>[] = [];
  for (const r of data) {
    let first = cell(r, m.first_name), last = cell(r, m.last_name);
    if (!first && !last && m.name !== undefined) {
      const full = cell(r, m.name)?.split(/\s+/) ?? [];
      first = full.shift() ?? null; last = full.join(' ') || null;
    }
    const email = cell(r, m.email)?.toLowerCase() ?? null;
    if ((!first && !last && !email) || (email && seen.has(email))) { skipped++; continue; }
    let company_id: string | null = null;
    const companyName = cell(r, m.company);
    if (companyName) {
      company_id = companyByName.get(companyName.toLowerCase()) ?? null;
      if (!company_id) {
        const { data: c } = await db.from('companies').insert({ name: companyName, owner_email: me.email, created_by: me.email }).select('id').single();
        if (c) { company_id = c.id; companyByName.set(companyName.toLowerCase(), c.id); newCompanies++; }
      }
    }
    if (email) seen.add(email);
    inserts.push({
      first_name: first, last_name: last, email, phone: cell(r, m.phone), title: cell(r, m.title),
      linkedin_url: cell(r, m.linkedin_url), notes: cell(r, m.notes), company_id, owner_email: me.email, created_by: me.email,
    });
  }
  for (let i = 0; i < inserts.length; i += 500) {
    const { error } = await db.from('contacts').insert(inserts.slice(i, i + 500));
    if (error) return { error: t.import.abortedContacts(created, error.message) };
    created += Math.min(500, inserts.length - i);
  }
  revalidatePath('/contacts'); revalidatePath('/companies');
  return { ok: t.import.doneContacts(created, newCompanies, skipped) };
}
