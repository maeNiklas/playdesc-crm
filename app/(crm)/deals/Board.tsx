'use client';

import Link from 'next/link';
import { useOptimistic, useState, useTransition } from 'react';
import { moveDeal } from '../actions';
import { today } from '@/lib/format';
import { useI18n } from '@/app/components/I18n';

type Stage = { id: string; name: string; probability: number; kind: string };
export type BoardDeal = { id: string; name: string; amount: number | null; currency: string; close_date: string | null; stage_id: string; owner_email: string | null; company: string | null };

/** Pipeline som kanban. Dra ett kort till en annan kolumn för att byta steg. */
export function Board({ stages, deals }: { stages: Stage[]; deals: BoardDeal[] }) {
  const { t, f } = useI18n();
  const [items, move] = useOptimistic(deals, (cur, { id, stage }: { id: string; stage: string }) => cur.map((d) => (d.id === id ? { ...d, stage_id: stage } : d)));
  const [, start] = useTransition();
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const now = today();

  function moveTo(id: string | null, stageId: string) {
    if (!id || items.find((d) => d.id === id)?.stage_id === stageId) return;
    start(async () => {
      move({ id, stage: stageId });
      try { await moveDeal(id, stageId); setErr(''); } catch { setErr(t.deal.moveFailed); }
    });
  }

  function drop(stageId: string) {
    const id = dragging;
    setOver(null); setDragging(null);
    moveTo(id, stageId);
  }

  return <>
    {err && <div className="notice err" style={{ marginBottom: 12 }}>{err}</div>}
    <div className="board">
      {stages.map((s) => {
        const list = items.filter((d) => d.stage_id === s.id);
        const sum = list.reduce((a, d) => a + (Number(d.amount) || 0), 0);
        return (
          <div key={s.id} className={`col${over === s.id ? ' over' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setOver(s.id); }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null); }}
            onDrop={(e) => { e.preventDefault(); drop(s.id); }}>
            <div className="col-head">
              <div className="t"><span>{s.name}</span><span className="muted">{list.length}</span></div>
              <div className="s">{f.money(sum)}{s.kind === 'open' ? ` · ${s.probability} %` : ''}</div>
            </div>
            <div className="col-body">
              {list.map((d) => (
                <div key={d.id} className={`dcard${dragging === d.id ? ' dragging' : ''}`} draggable
                  onDragStart={(e) => { setDragging(d.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', d.id); }}
                  onDragEnd={() => { setDragging(null); setOver(null); }}>
                  <Link href={`/deals/${d.id}`} draggable={false}>{d.name}</Link>
                  {d.company && <span className="muted">{d.company}</span>}
                  <div className="meta">
                    <span>{f.money(d.amount, d.currency)}</span>
                    {d.close_date && <span className={s.kind === 'open' && d.close_date < now ? 'overdue' : ''}>{f.date(d.close_date)}</span>}
                  </div>
                  {d.owner_email && <span className="muted small">{d.owner_email.split('@')[0]}</span>}
                  <select aria-label={t.deal.moveLabel(d.name)} className="small" value={d.stage_id} style={{ padding: '2px 4px' }}
                    onChange={(e) => moveTo(d.id, e.target.value)}>
                    {stages.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  </>;
}
