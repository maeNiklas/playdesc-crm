'use client';

import { useActionState, useEffect, useRef } from 'react';
import type { ActionState } from '@/app/(crm)/actions';
import { useI18n } from './I18n';
import { isStaleDeployError } from './stale';

type Props = {
  action: (s: ActionState, f: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
  /** Töm formuläret när åtgärden lyckats (t.ex. ny aktivitet eller uppgift). */
  resetOnOk?: boolean;
  submit?: string;
  pendingLabel?: string;
  extra?: React.ReactNode;
};

/** Formulär som visar fel/klar-meddelande från en serveråtgärd. */
export function ActionForm({ action, children, className = 'form', resetOnOk, submit, pendingLabel, extra }: Props) {
  const { t } = useI18n();
  // Om sidan är från en äldre version (ny deploy sedan sidan öppnades) visas ett meddelande i stället för en krasch.
  const [state, run, pending] = useActionState(async (s: ActionState, f: FormData): Promise<ActionState> => {
    try { return await action(s, f); }
    catch (e) { if (isStaleDeployError(e)) return { error: t.common.appUpdated }; throw e; }
  }, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok && resetOnOk) ref.current?.reset(); }, [state, resetOnOk]);
  return (
    <form ref={ref} action={run} className={className}>
      {children}
      <div className="row">
        <button className="btn-primary" disabled={pending}>{pending ? (pendingLabel ?? t.common.saving) : (submit ?? t.common.save)}</button>
        {extra}
      </div>
      {state?.error && <div className="notice err" role="alert">{state.error}</div>}
      {state?.ok && <div className="notice ok" role="status">{state.ok}</div>}
    </form>
  );
}
