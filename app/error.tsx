'use client';

import { useEffect } from 'react';
import { useI18n } from './components/I18n';
import { isStaleDeployError, reloadOnce } from './components/stale';

/** Felsida för hela appen. Är felet att sidan kommer från en äldre version laddas den om automatiskt. */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  const stale = isStaleDeployError(error);
  useEffect(() => { if (stale) reloadOnce(); }, [stale]);
  return (
    <main className="login">
      <h1>{t.common.errorTitle}</h1>
      <p className="muted">{stale ? t.common.appUpdated : t.common.errorText}</p>
      {error.digest && <p className="muted small">Ref: {error.digest}</p>}
      <div className="row">
        <button type="button" className="btn-primary" onClick={() => window.location.reload()}>{t.common.reload}</button>
        {!stale && <button type="button" className="btn" onClick={() => reset()}>OK</button>}
      </div>
    </main>
  );
}
