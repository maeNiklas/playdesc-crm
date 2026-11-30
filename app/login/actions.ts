'use server';

import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export async function signInWithPassword(_: unknown, formData: FormData) {
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const password = String(formData.get('password') ?? '');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !password) return { error: 'Ange e-post och lösenord.' };
  const { data: m } = await createAdminClient().from('members').select('email').eq('email', email).maybeSingle();
  if (!m) return { error: 'Fel e-post eller lösenord.' };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: /invalid/i.test(error.message) ? 'Fel e-post eller lösenord.' : error.message };
  redirect('/');
}
