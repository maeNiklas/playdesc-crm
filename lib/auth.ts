import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createAdminClient } from './supabase/admin';
import { createClient } from './supabase/server';

export type Member = { email: string; name: string | null; role: 'admin' | 'user' };

/** Inloggad medlem. Skickar till /login om ingen session eller om e-posten inte är medlem. */
export const requireMember = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) redirect('/login');
  const email = user.email.toLowerCase();
  const db = createAdminClient();
  const { data: me } = await db.from('members').select('email, name, role').eq('email', email).maybeSingle();
  if (!me) redirect('/login?error=not_invited');
  return { db, me: me as Member };
});

export async function requireAdmin() {
  const ctx = await requireMember();
  if (ctx.me.role !== 'admin') redirect('/');
  return ctx;
}

/** Alla medlemmar – för ägar- och ansvarig-väljare. */
export const listMembers = cache(async () => {
  const { db } = await requireMember();
  const { data } = await db.from('members').select('email, name, role').order('email');
  return (data ?? []) as Member[];
});
