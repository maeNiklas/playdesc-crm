export const dynamic = 'force-dynamic';

import { isConfigured } from '@/lib/env';
import { redirect } from 'next/navigation';

export default function Setup() {
  if (isConfigured) redirect('/');
  return (
    <main className="login" style={{ maxWidth: 560 }}>
      <h1>Koppla databasen</h1>
      <p>CRM:et behöver ett Supabase-projekt. Sätt följande miljövariabler i Vercel (eller i <code>.env.local</code> lokalt) och starta om:</p>
      <ul>
        <li><code>NEXT_PUBLIC_SUPABASE_URL</code></li>
        <li><code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code></li>
        <li><code>SUPABASE_SERVICE_ROLE_KEY</code></li>
        <li><code>POSTGRES_URL_NON_POOLING</code> – tabellerna skapas vid build</li>
        <li><code>BOOTSTRAP_ADMIN_EMAIL</code> och <code>BOOTSTRAP_ADMIN_PASSWORD</code> – första administratören</li>
      </ul>
      <p className="muted">Se README.md för steg för steg.</p>
    </main>
  );
}
