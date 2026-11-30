import Link from 'next/link';
import type { Member } from '@/lib/auth';

/** Sökfält + filter som GET-formulär, så att filtren hamnar i adressen och går att dela. */
export function Filters({ q, owner, members, children }: { q?: string; owner?: string; members: Member[]; children?: React.ReactNode }) {
  return (
    <form className="row" style={{ marginBottom: 12 }}>
      <input type="search" name="q" defaultValue={q} placeholder="Sök…" aria-label="Sök" style={{ width: 240 }} />
      <select name="owner" defaultValue={owner ?? ''} aria-label="Ägare">
        <option value="">Alla ägare</option>
        <option value="me">Mina</option>
        {members.map((m) => <option key={m.email} value={m.email}>{m.name ?? m.email}</option>)}
      </select>
      {children}
      <button className="btn">Filtrera</button>
    </form>
  );
}

export const PAGE_SIZE = 50;

export function Pager({ page, total, params }: { page: number; total: number; params: Record<string, string | undefined> }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages <= 1) return null;
  const href = (p: number) => '?' + new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([, v]) => v)) as Record<string, string>, page: String(p) });
  return (
    <div className="pager">
      <span className="muted">Sida {page} av {pages} · {total} st</span>
      {page > 1 && <Link className="btn btn-sm" href={href(page - 1)}>Föregående</Link>}
      {page < pages && <Link className="btn btn-sm" href={href(page + 1)}>Nästa</Link>}
    </div>
  );
}
