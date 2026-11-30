import { redirect } from 'next/navigation';

/** Gammal adress – behåller ?connected=/?error= från Google/Microsoft-inloggningen. */
export default async function Old({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const q = new URLSearchParams(await searchParams).toString();
  redirect(`/settings/mailboxes${q ? `?${q}` : ''}`);
}
