'use client';

import { useActionState, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { LanguageSwitch, useI18n } from '../components/I18n';
import { signInWithPassword } from './actions';

export default function LoginPage() {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(signInWithPassword, null as null | { error?: string });
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState<'' | 'google' | 'azure'>('');

  useEffect(() => { setCode(new URLSearchParams(window.location.search).get('error') ?? ''); }, []);
  const urlError = code ? (code === 'not_invited' ? t.login.notInvited : t.login.failed) : '';

  async function oauth(provider: 'google' | 'azure') {
    setBusy(provider); setErr(''); setCode('');
    const { error } = await createClient().auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback`, scopes: provider === 'azure' ? 'email openid profile' : undefined },
    });
    if (error) {
      setBusy('');
      setErr(/not enabled|unsupported provider/i.test(error.message) ? t.login.providerOff(provider === 'google' ? 'Google' : 'Microsoft') : error.message);
    }
  }

  return (
    <main className="login">
      <div className="row" style={{ justifyContent: 'space-between', paddingBottom: 22 }}>
        <div className="brand" style={{ padding: 0 }}><span className="brand-mark">pd</span><span>{t.appName}</span></div>
        <LanguageSwitch className="small" />
      </div>
      <h1>{t.login.title}</h1>
      <p className="muted" style={{ margin: 0 }}>{t.login.subtitle}</p>
      <div className="oauth">
        <button type="button" onClick={() => oauth('google')} disabled={!!busy}>{busy === 'google' ? t.login.redirecting : t.login.google}</button>
        <button type="button" onClick={() => oauth('azure')} disabled={!!busy}>{busy === 'azure' ? t.login.redirecting : t.login.microsoft}</button>
      </div>
      {(err || urlError) && <div className="notice err" style={{ marginTop: 12 }}>{err || urlError}</div>}
      <div className="divider"><span>{t.login.or}</span></div>
      <form action={action} className="form">
        <label>{t.common.email}<input type="email" name="email" required autoComplete="username" /></label>
        <label>{t.login.password}<input type="password" name="password" required autoComplete="current-password" /></label>
        <button className="btn-primary" disabled={pending} style={{ justifyContent: 'center' }}>{pending ? t.login.submitting : t.login.submit}</button>
        {state?.error && <div className="notice err">{state.error}</div>}
      </form>
    </main>
  );
}
