'use client';

import { useActionState, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { signInWithPassword } from './actions';

const ERRORS: Record<string, string> = {
  not_invited: 'Kontot har inte bjudits in till CRM:et. Be en administratör lägga till din e-postadress.',
  auth: 'Inloggningen misslyckades. Försök igen.',
};

export default function LoginPage() {
  const [state, action, pending] = useActionState(signInWithPassword, null as null | { error?: string });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState<'' | 'google' | 'azure'>('');

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('error');
    if (code) setErr(ERRORS[code] ?? ERRORS.auth!);
  }, []);

  async function oauth(provider: 'google' | 'azure') {
    setBusy(provider); setErr('');
    const { error } = await createClient().auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback`, scopes: provider === 'azure' ? 'email openid profile' : undefined },
    });
    if (error) {
      setBusy('');
      setErr(/not enabled|unsupported provider/i.test(error.message)
        ? `Inloggning med ${provider === 'google' ? 'Google' : 'Microsoft'} är inte aktiverad. Använd e-post och lösenord.`
        : error.message);
    }
  }

  return (
    <main className="login">
      <div className="brand" style={{ padding: '0 0 22px' }}><span className="brand-mark">pd</span><span>playdesc CRM</span></div>
      <h1>Logga in</h1>
      <p className="muted" style={{ margin: 0 }}>Med ditt jobbkonto eller e-post och lösenord.</p>
      <div className="oauth">
        <button type="button" onClick={() => oauth('google')} disabled={!!busy}>{busy === 'google' ? 'Skickar vidare…' : 'Fortsätt med Google'}</button>
        <button type="button" onClick={() => oauth('azure')} disabled={!!busy}>{busy === 'azure' ? 'Skickar vidare…' : 'Fortsätt med Microsoft'}</button>
      </div>
      {err && <div className="notice err" style={{ marginTop: 12 }}>{err}</div>}
      <div className="divider"><span>eller</span></div>
      <form action={action} className="form">
        <label>E-post<input type="email" name="email" required autoComplete="username" /></label>
        <label>Lösenord<input type="password" name="password" required autoComplete="current-password" /></label>
        <button className="btn-primary" disabled={pending} style={{ justifyContent: 'center' }}>{pending ? 'Loggar in…' : 'Logga in'}</button>
        {state?.error && <div className="notice err">{state.error}</div>}
      </form>
    </main>
  );
}
