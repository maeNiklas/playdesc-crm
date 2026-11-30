import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

/** Tar emot inloggning via Google/Microsoft. Bara medlemmar släpps in. */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  if (!code) return NextResponse.redirect(`${origin}/login?error=auth`);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user?.email) return NextResponse.redirect(`${origin}/login?error=auth`);
  const { data: m } = await createAdminClient().from('members').select('email').eq('email', data.user.email.toLowerCase()).maybeSingle();
  if (!m) {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/login?error=not_invited`);
  }
  return NextResponse.redirect(`${origin}/`);
}
