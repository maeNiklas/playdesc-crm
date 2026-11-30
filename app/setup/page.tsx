export const dynamic = 'force-dynamic';

import { redirect } from 'next/navigation';
import { isConfigured } from '@/lib/env';
import { i18n } from '@/lib/locale';

export default async function Setup() {
  if (isConfigured) redirect('/');
  const { t } = await i18n();
  return (
    <main className="login" style={{ maxWidth: 560 }}>
      <h1>{t.setup.title}</h1>
      <p>{t.setup.intro}</p>
      <ul>
        <li><code>NEXT_PUBLIC_SUPABASE_URL</code></li>
        <li><code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code></li>
        <li><code>SUPABASE_SERVICE_ROLE_KEY</code></li>
        <li><code>POSTGRES_URL_NON_POOLING</code> – {t.setup.migrations}</li>
        <li><code>BOOTSTRAP_ADMIN_EMAIL</code> + <code>BOOTSTRAP_ADMIN_PASSWORD</code> – {t.setup.admin}</li>
      </ul>
      <p className="muted">{t.setup.readme}</p>
    </main>
  );
}
