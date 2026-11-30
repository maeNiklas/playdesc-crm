'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireAdmin, requireMember } from '@/lib/auth';
import type { Dict } from '@/lib/i18n';
import { i18n } from '@/lib/locale';
import { clean, normalizeDomain, parseAmount } from '@/lib/normalize';
import { FIELD_TYPES, fieldKey, parseCustom, parseValue, type FieldObject } from '@/lib/fields';
import { customFields } from '@/lib/queries';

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

/** Läser egna attribut ur formuläret (fält "cf_<nyckel>") och slår ihop med befintliga värden. */
async function customFromForm(db: any, object: FieldObject, id: string | null, f: FormData, t: Dict) {
  const fields = await customFields(object);
  if (!fields.length || !f.has('__custom')) return { custom: undefined as Record<string, unknown> | undefined };
  const { values, invalid } = parseCustom(fields, (k) => (fields.find((x) => x.key === k)?.type === 'boolean' ? (f.get(`cf_${k}`) ? 'true' : 'false') : f.get(`cf_${k}`)));
  if (invalid.length) return { error: t.fields.invalid(invalid.join(', ')) };
  let existing: Record<string, unknown> = {};
  if (id) existing = ((await db.from(object).select('custom').eq('id', id).maybeSingle()).data?.custom ?? {}) as Record<string, unknown>;
  return { custom: { ...existing, ...values } };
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
  const cf = await customFromForm(db, 'companies', id, f, t);
  if ('error' in cf) return { error: cf.error };
  if (cf.custom) Object.assign(row, { custom: cf.custom });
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
  const cf = await customFromForm(db, 'contacts', id, f, t);
  if ('error' in cf) return { error: cf.error };
  if (cf.custom) Object.assign(row, { custom: cf.custom });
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
  revalidatePath('/settings', 'layout');
  return { ok: t.ok.memberAdded(email) };
}

export async function setMemberRole(email: string, role: 'admin' | 'user') {
  const { db, me } = await requireAdmin();
  if (email === me.email) return;
  await db.from('members').update({ role: role === 'admin' ? 'admin' : 'user' }).eq('email', email);
  revalidatePath('/settings', 'layout');
}

export async function removeMember(email: string) {
  const { db, me } = await requireAdmin();
  if (email === me.email) return;
  await db.from('members').delete().eq('email', email);
  revalidatePath('/settings', 'layout');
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
  revalidatePath('/settings', 'layout'); revalidatePath('/deals');
  return { ok: t.ok.stageSaved };
}

export async function deleteStage(id: string): Promise<ActionState> {
  const { db } = await requireAdmin();
  const { t } = await i18n();
  const { count } = await db.from('deals').select('id', { count: 'exact', head: true }).eq('stage_id', uuid.parse(id));
  if (count) return { error: t.errors.stageHasDeals(count) };
  await db.from('stages').delete().eq('id', id);
  revalidatePath('/settings', 'layout'); revalidatePath('/deals');
  return { ok: t.ok.stageDeleted };
}

/* ---------------- Egna attribut (admin) ---------------- */

export async function saveField(_: ActionState, f: FormData): Promise<ActionState> {
  const { db } = await requireAdmin();
  const { t } = await i18n();
  const id = optUuid(f.get('id'));
  const object = z.enum(['companies', 'contacts']).safeParse(f.get('object'));
  if (!object.success) return { error: t.errors.invalid };
  const label = str(f, 'label');
  if (!label) return { error: t.fields.labelMissing };
  const options = [...new Set(String(f.get('options') ?? '').split(/[\n,;]/).map((o) => o.trim()).filter(Boolean))].slice(0, 100);
  if (id) {
    const { data: cur } = await db.from('custom_fields').select('type').eq('id', id).maybeSingle();
    if (cur?.type === 'select' && !options.length) return { error: t.fields.optionsMissing };
    const { error } = await db.from('custom_fields').update({ label, options }).eq('id', id);
    if (error) return dbError(t, error);
    revalidatePath('/', 'layout');
    return { ok: t.common.saved };
  }
  const type = z.enum(FIELD_TYPES).safeParse(f.get('type'));
  if (!type.success) return { error: t.errors.invalid };
  if (type.data === 'select' && !options.length) return { error: t.fields.optionsMissing };
  const existing = await customFields(object.data);
  let key = fieldKey(label);
  for (let n = 2; existing.some((x) => x.key === key); n++) key = `${fieldKey(label).slice(0, 36)}_${n}`;
  const position = (existing.at(-1)?.position ?? 0) + 1;
  const { error } = await db.from('custom_fields').insert({ object: object.data, key, label, type: type.data, options, position });
  if (error) return dbError(t, error);
  revalidatePath('/', 'layout');
  return { ok: t.fields.added(label) };
}

export async function moveField(id: string, dir: -1 | 1) {
  const { db } = await requireAdmin();
  const { data: f } = await db.from('custom_fields').select('id, object').eq('id', uuid.parse(id)).maybeSingle();
  if (!f) return;
  const list = await customFields(f.object as FieldObject);
  const i = list.findIndex((x) => x.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j]!, list[i]!];
  await Promise.all(list.map((x, n) => db.from('custom_fields').update({ position: n + 1 }).eq('id', x.id)));
  revalidatePath('/', 'layout');
}

/** Tar bort attributet och dess värden på alla poster. */
export async function deleteField(id: string) {
  const { db } = await requireAdmin();
  const { data: f } = await db.from('custom_fields').delete().eq('id', uuid.parse(id)).select('object, key').maybeSingle();
  if (f) {
    // Rensa värdet i omgångar; rader utan värdet faller ur filtret efter uppdatering.
    for (;;) {
      const { data } = await db.from(f.object).select('id, custom').not(`custom->${f.key}`, 'is', null).range(0, 999);
      if (!data?.length) break;
      await Promise.all(data.map((r: any) => { const c = { ...r.custom }; delete c[f.key]; return db.from(f.object).update({ custom: c }).eq('id', r.id); }));
      if (data.length < 1000) break;
    }
  }
  revalidatePath('/', 'layout');
}

/* ---------------- Import ---------------- */
// Filen tolkas i webbläsaren och skickas hit i delar (CHUNK rader). Dubbletter kontrolleras mot databasen per del,
// så det finns ingen gräns för antal rader.

export type ImportChunkResult = { created: number; skipped: number; newCompanies: number; error?: string };

const chunkSchema = z.array(z.record(z.string(), z.string().nullable())).max(1000);

/** Kör `fn` på värdena i omgångar om 100 (för `in`-filter) och samlar resultaten. */
async function inBatches<T>(values: string[], fn: (part: string[]) => PromiseLike<{ data: T[] | null }>) {
  const out: T[] = [];
  for (let i = 0; i < values.length; i += 100) out.push(...((await fn(values.slice(i, i + 100))).data ?? []));
  return out;
}

/** Infogar rader; om hela omgången stoppas (t.ex. dubblett) prövas raderna en och en. Returnerar antal infogade. */
async function insertRows(db: any, table: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return 0;
  const { error } = await db.from(table).insert(rows);
  if (!error) return rows.length;
  let n = 0;
  for (const r of rows) if (!(await db.from(table).insert(r)).error) n++;
  return n;
}

export async function importChunk(kind: 'companies' | 'contacts', input: unknown): Promise<ImportChunkResult> {
  const { db, me } = await requireMember();
  const parsed = chunkSchema.safeParse(input);
  if (!parsed.success) return { created: 0, skipped: 0, newCompanies: 0, error: 'Invalid data.' };
  const rows = parsed.data;
  const v = (r: Record<string, string | null>, k: string) => clean(r[k]);
  const fields = (await customFields(kind)).filter((f) => rows.some((r) => `cf_${f.key}` in r));
  /** Egna attribut ur raden; ogiltiga värden hoppas över (fältet lämnas tomt). */
  const customOf = (r: Record<string, string | null>) => {
    const out: Record<string, unknown> = {};
    for (const f of fields) {
      const p = parseValue(f.type, r[`cf_${f.key}`], f.options);
      if (!('error' in p) && p.value !== null) out[f.key] = p.value;
    }
    return out;
  };

  if (kind === 'companies') {
    const prepared = rows.map((r) => ({ r, name: v(r, 'name'), domain: normalizeDomain(v(r, 'domain')) }));
    const names = [...new Set(prepared.map((p) => p.name?.toLowerCase()).filter(Boolean) as string[])];
    const domains = [...new Set(prepared.map((p) => p.domain).filter(Boolean) as string[])];
    const [byName, byDomain] = await Promise.all([
      inBatches<{ name_key: string }>(names, (part) => db.from('companies').select('name_key').in('name_key', part)),
      inBatches<{ domain: string }>(domains, (part) => db.from('companies').select('domain').in('domain', part)),
    ]);
    const seenName = new Set(byName.map((c) => c.name_key));
    const seenDomain = new Set(byDomain.map((c) => c.domain.toLowerCase()));
    const inserts: Record<string, unknown>[] = [];
    let skipped = 0;
    for (const { r, name, domain } of prepared) {
      if (!name || seenName.has(name.toLowerCase()) || (domain && seenDomain.has(domain))) { skipped++; continue; }
      seenName.add(name.toLowerCase()); if (domain) seenDomain.add(domain);
      const emp = v(r, 'employees')?.replace(/\s/g, '');
      inserts.push({
        name, domain, org_number: v(r, 'org_number'), industry: v(r, 'industry'),
        employees: emp && /^\d+$/.test(emp) ? Number(emp) : null,
        city: v(r, 'city'), country: v(r, 'country'), phone: v(r, 'phone'),
        linkedin_url: v(r, 'linkedin_url'), notes: v(r, 'notes'), owner_email: me.email, created_by: me.email, custom: customOf(r),
      });
    }
    const created = await insertRows(db, 'companies', inserts);
    return { created, skipped: skipped + inserts.length - created, newCompanies: 0 };
  }

  const prepared = rows.map((r) => {
    let first = v(r, 'first_name'), last = v(r, 'last_name');
    if (!first && !last) { const full = v(r, 'name')?.split(/\s+/) ?? []; first = full.shift() ?? null; last = full.join(' ') || null; }
    return { r, first, last, email: v(r, 'email')?.toLowerCase() ?? null, company: v(r, 'company') };
  });
  const emails = [...new Set(prepared.map((p) => p.email).filter(Boolean) as string[])];
  const companyKeys = [...new Set(prepared.map((p) => p.company?.toLowerCase()).filter(Boolean) as string[])];
  const [existingEmails, existingCompanies] = await Promise.all([
    inBatches<{ email: string }>(emails, (part) => db.from('contacts').select('email').in('email', part)),
    inBatches<{ id: string; name_key: string }>(companyKeys, (part) => db.from('companies').select('id, name_key').in('name_key', part)),
  ]);
  const seen = new Set(existingEmails.map((c) => c.email.toLowerCase()));
  const companyId = new Map(existingCompanies.map((c) => [c.name_key, c.id]));
  // Bolag som saknas skapas i en omgång
  const missing = new Map<string, string>();
  for (const p of prepared) if (p.company && !companyId.has(p.company.toLowerCase())) missing.set(p.company.toLowerCase(), p.company);
  let newCompanies = 0;
  if (missing.size) {
    const { data } = await db.from('companies').insert([...missing.values()].map((name) => ({ name, owner_email: me.email, created_by: me.email }))).select('id, name_key');
    for (const c of data ?? []) { companyId.set(c.name_key, c.id); newCompanies++; }
    if (!data) for (const name of missing.values()) {
      const { data: c } = await db.from('companies').insert({ name, owner_email: me.email, created_by: me.email }).select('id, name_key').maybeSingle();
      if (c) { companyId.set(c.name_key, c.id); newCompanies++; }
    }
  }
  const inserts: Record<string, unknown>[] = [];
  let skipped = 0;
  for (const p of prepared) {
    if ((!p.first && !p.last && !p.email) || (p.email && seen.has(p.email))) { skipped++; continue; }
    if (p.email) seen.add(p.email);
    inserts.push({
      first_name: p.first, last_name: p.last, email: p.email, phone: v(p.r, 'phone'), title: v(p.r, 'title'),
      linkedin_url: v(p.r, 'linkedin_url'), notes: v(p.r, 'notes'),
      company_id: p.company ? companyId.get(p.company.toLowerCase()) ?? null : null, owner_email: me.email, created_by: me.email,
      custom: customOf(p.r),
    });
  }
  const created = await insertRows(db, 'contacts', inserts);
  return { created, skipped: skipped + inserts.length - created, newCompanies };
}

export async function importDone() {
  await requireMember();
  revalidatePath('/companies'); revalidatePath('/contacts'); revalidatePath('/');
}
