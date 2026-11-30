import { NextResponse } from 'next/server';
import { syncMailboxes } from '@/lib/mail/sync';

export const maxDuration = 60;

/** Nattlig synk av alla mejlkorgar (Vercel Cron). Kräver CRON_SECRET, som Vercel skickar som Bearer-token. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const results = await syncMailboxes({ budgetMs: 50_000 });
  return NextResponse.json({ results });
}
