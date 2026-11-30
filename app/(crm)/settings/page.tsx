import { redirect } from 'next/navigation';
import { requireMember } from '@/lib/auth';

/** /settings öppnar första relevanta undersidan. */
export default async function Settings() {
  const { me } = await requireMember();
  redirect(me.role === 'admin' ? '/settings/users' : '/settings/mailboxes');
}
