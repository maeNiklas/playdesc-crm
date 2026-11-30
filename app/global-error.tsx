'use client';

import { useEffect } from 'react';
import { isStaleDeployError, reloadOnce } from './components/stale';

/** Sista skyddsnätet om även grundlayouten kraschar. Tvåspråkig eftersom språkinställningen inte är laddad här. */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  const stale = isStaleDeployError(error);
  useEffect(() => { if (stale) reloadOnce(); }, [stale]);
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 420, margin: '15vh auto', padding: '0 16px', color: '#1d1f24' }}>
        <h1 style={{ fontSize: 20 }}>Something went wrong · Något gick fel</h1>
        <p style={{ color: '#6f7380' }}>
          {stale ? 'A new version has been published. Reload the page. · En ny version har publicerats. Ladda om sidan.'
            : 'The page couldn’t be shown. · Sidan kunde inte visas.'}
        </p>
        <button type="button" onClick={() => window.location.reload()}
          style={{ background: '#2563eb', color: '#fff', border: 0, borderRadius: 8, padding: '8px 14px', cursor: 'pointer' }}>
          Reload · Ladda om
        </button>
      </body>
    </html>
  );
}
