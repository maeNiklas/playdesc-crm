import Link from 'next/link';
import { ACTIVITY_ICON } from '@/app/components/icons';
import { dateTime, personName, TYPE_LABEL } from '@/lib/format';
import type { Activity } from '@/lib/queries';
import { DeleteActivity } from './client';

/** Aktivitetshistorik. `hide` döljer länken till posten man redan står på. */
export function Timeline({ items, hide }: { items: Activity[]; hide?: 'company' | 'contact' | 'deal' }) {
  if (!items.length) return <p className="muted small" style={{ margin: 0 }}>Inga aktiviteter ännu.</p>;
  return (
    <div className="timeline">
      {items.map((a) => {
        const Icon = ACTIVITY_ICON[a.type] ?? ACTIVITY_ICON.note!;
        return (
          <div key={a.id} className="tl-item">
            <span className="tl-ico" title={TYPE_LABEL[a.type]}><Icon /></span>
            <div style={{ minWidth: 0 }}>
              <div className="tl-head">
                <strong>{a.subject || TYPE_LABEL[a.type]}</strong>
                <span className="muted small">{dateTime(a.occurred_at)} · {a.author_email?.split('@')[0]}</span>
                {hide !== 'company' && a.companies && <Link className="small" href={`/companies/${a.companies.id}`}>{a.companies.name}</Link>}
                {hide !== 'contact' && a.contacts && <Link className="small" href={`/contacts/${a.contacts.id}`}>{personName(a.contacts)}</Link>}
                {hide !== 'deal' && a.deals && <Link className="small" href={`/deals/${a.deals.id}`}>{a.deals.name}</Link>}
                <span style={{ marginLeft: 'auto' }}><DeleteActivity id={a.id} /></span>
              </div>
              {a.body && <div className="tl-body">{a.body}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
