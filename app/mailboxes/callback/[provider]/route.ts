import { NextResponse, after } from 'next/server';
import { cookies } from 'next/headers';
import { requireMember } from '@/lib/auth';
import { connectMailbox, isMailProvider } from '@/lib/mail/providers';
import { syncMailboxes } from '@/lib/mail/sync';

export const maxDuration = 60;

/** Tar emot Google/Microsoft-inloggningen, sparar mejlkorgen och startar första synken i bakgrunden. */
export async function GET(request: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { me } = await requireMember();
  const { provider } = await params;
  const url = new URL(request.url);
  const back = (q: string) => NextResponse.redirect(`${url.origin}/settings/mailboxes?${q}`);
  const jar = await cookies();
  const expected = jar.get('mb_state')?.value;
  jar.delete({ name: 'mb_state', path: '/mailboxes' });
  if (!isMailProvider(provider)) return back('error=not_configured');
  if (url.searchParams.get('error')) return back(`error=${encodeURIComponent(url.searchParams.get('error_description') ?? url.searchParams.get('error')!)}`);
  const code = url.searchParams.get('code');
  if (!code || !expected || url.searchParams.get('state') !== expected) return back('error=state');
  try {
    const address = await connectMailbox(provider, me.email, code, `${url.origin}/mailboxes/callback/${provider}`);
    after(() => syncMailboxes({ userEmail: me.email }).then(() => undefined));
    return back(`connected=${encodeURIComponent(address)}`);
  } catch (e) {
    return back(`error=${encodeURIComponent(String((e as Error).message).slice(0, 200))}`);
  }
}
