'use client';

import { useTransition } from 'react';

/** Knapp som frågar innan den kör en serveråtgärd (t.ex. ta bort). */
export function ConfirmButton({ action, confirm, children, className = 'btn-danger btn-sm' }: {
  action: () => Promise<unknown>; confirm: string; children: React.ReactNode; className?: string;
}) {
  const [pending, start] = useTransition();
  return (
    <button type="button" className={className} disabled={pending}
      onClick={() => { if (window.confirm(confirm)) start(async () => { const r = await action(); if (r && typeof r === 'object' && 'error' in r && r.error) alert(String(r.error)); }); }}>
      {children}
    </button>
  );
}
