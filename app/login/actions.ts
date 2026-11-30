'use server';

import { redirect } from 'next/navigation';
import { i18n } from '@/lib/locale';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export async function signInWithPassword(_: unknown, formData: FormData) {
  const { t } = await i18n();
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const password = String(formData.get('password') ?? '');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !password) return { error: t.login.enterBoth };
  const { data: m } = await createAdminClient().from('members').select('email').eq('email', email).maybeSingle();
  if (!m) return { error: t.login.wrong };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: /invalid/i.test(error.message) ? t.login.wrong : error.message };
  redirect('/');
}
