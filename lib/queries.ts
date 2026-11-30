import 'server-only';
import { cache } from 'react';
import { requireMember } from './auth';
import type { CustomField, FieldObject } from './fields';

export type Ref = { company_id?: string; contact_id?: string; deal_id?: string };
type Named = { id: string; name: string } | null;
type Person = { id: string; first_name: string | null; last_name: string | null; email: string | null } | null;

export type Activity = {
  id: string; type: string; subject: string | null; body: string | null; occurred_at: string; author_email: string | null;
  direction: 'in' | 'out' | null; mailboxes: { address: string } | null;
  companies: Named; contacts: Person; deals: Named;
};
export type Task = {
  id: string; title: string; notes: string | null; due_date: string | null; done_at: string | null; assignee_email: string | null;
  companies: Named; contacts: Person; deals: Named;
};

const REL = 'companies(id, name), contacts(id, first_name, last_name, email), deals(id, name)';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- PostgREST-byggarens typer blir för djupa här
function scope(q: any, ref: Ref) {
  if (ref.company_id) q = q.eq('company_id', ref.company_id);
  if (ref.contact_id) q = q.eq('contact_id', ref.contact_id);
  if (ref.deal_id) q = q.eq('deal_id', ref.deal_id);
  return q;
}

export async function activitiesFor(ref: Ref, limit = 100) {
  const { db } = await requireMember();
  const q = scope(db.from('activities').select(`id, type, subject, body, occurred_at, author_email, direction, mailboxes(address), ${REL}`), ref);
  const { data } = await q.order('occurred_at', { ascending: false }).limit(limit);
  return (data ?? []) as unknown as Activity[];
}

export async function tasksFor(ref: Ref & { assignee?: string; open?: boolean }, limit = 200) {
  const { db } = await requireMember();
  let q = scope(db.from('tasks').select(`id, title, notes, due_date, done_at, assignee_email, ${REL}`), ref);
  if (ref.assignee) q = q.eq('assignee_email', ref.assignee);
  if (ref.open) q = q.is('done_at', null);
  const { data } = await q.order('done_at', { ascending: true, nullsFirst: true }).order('due_date', { ascending: true, nullsFirst: false }).limit(limit);
  return (data ?? []) as unknown as Task[];
}

export async function stages() {
  const { db } = await requireMember();
  const { data } = await db.from('stages').select('id, name, position, probability, kind').order('position');
  return (data ?? []) as { id: string; name: string; position: number; probability: number; kind: 'open' | 'won' | 'lost' }[];
}

export async function companyOptions() {
  const { db } = await requireMember();
  const { data } = await db.from('companies').select('id, name').order('name').limit(5000);
  return (data ?? []) as { id: string; name: string }[];
}

export async function contactOptions(companyId?: string | null) {
  const { db } = await requireMember();
  let q = db.from('contacts').select('id, first_name, last_name, email, company_id').order('first_name').limit(5000);
  if (companyId) q = q.eq('company_id', companyId);
  const { data } = await q;
  return (data ?? []) as { id: string; first_name: string | null; last_name: string | null; email: string | null; company_id: string | null }[];
}

/** Sanerar söktext för PostgREST-filter (or/ilike). */
export function searchTerm(q: string) {
  return q.replace(/[,()*%"\\]/g, ' ').trim().slice(0, 100);
}

/** Egna attribut för ett objekt, i visningsordning. */
export const customFields = cache(async (object: FieldObject): Promise<CustomField[]> => {
  const { db } = await requireMember();
  const { data } = await db.from('custom_fields').select('id, object, key, label, type, options, position').eq('object', object).order('position').order('created_at');
  return (data ?? []) as CustomField[];
});
