'use client';

import { useOptimistic, useTransition } from 'react';
import { moveDeal } from '../../actions';
import { useI18n } from '@/app/components/I18n';

/** Stegväljare överst på en affär – klicka på ett steg för att flytta affären dit. */
export function StagePicker({ dealId, current, stages }: { dealId: string; current: string; stages: { id: string; name: string; kind: string }[] }) {
  const { t } = useI18n();
  const [value, set] = useOptimistic(current);
  const [pending, start] = useTransition();
  const idx = stages.findIndex((s) => s.id === value);
  return (
    <div className="row" style={{ gap: 4, marginBottom: 16 }} role="group" aria-label={t.deal.stagesLabel}>
      {stages.map((s, i) => {
        const active = s.id === value;
        const passed = stages[idx]?.kind === 'open' && i < idx && s.kind === 'open';
        return (
          <button key={s.id} type="button" disabled={pending} aria-pressed={active}
            className={active ? 'btn-primary btn-sm' : 'btn btn-sm'}
            style={passed ? { background: 'var(--accent-soft)' } : undefined}
            onClick={() => { if (!active) start(async () => { set(s.id); await moveDeal(dealId, s.id); }); }}>
            {s.name}
          </button>
        );
      })}
    </div>
  );
}
