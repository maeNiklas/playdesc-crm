import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { requireMember } from '@/lib/auth';
import { authorizeUrl, isMailProvider, providerConfigured } from '@/lib/mail/providers';

/** Startar Google/Microsoft-inloggningen för att koppla en mejlkorg till den inloggade användaren. */
export async function GET(request: Request, { params }: { params: Promise<{ provider: string }> }) {
  await requireMember();
  const { provider } = await params;
  const origin = new URL(request.url).origin;
  if (!isMailProvider(provider) || !providerConfigured(provider)) return NextResponse.redirect(`${origin}/settings/mailboxes?error=not_configured`);
  const state = randomBytes(16).toString('hex');
  const res = NextResponse.redirect(authorizeUrl(provider, `${origin}/mailboxes/callback/${provider}`, state));
  res.cookies.set('mb_state', state, { httpOnly: true, secure: true, sameSite: 'lax', path: '/mailboxes', maxAge: 600 });
  return res;
}
