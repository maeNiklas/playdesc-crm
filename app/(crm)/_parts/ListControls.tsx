import Link from 'next/link';
import type { Member } from '@/lib/auth';
import { i18n } from '@/lib/locale';

/** Sökfält + filter som GET-formulär, så att filtren hamnar i adressen och går att dela. */
export async function Filters({ q, owner, members, children }: { q?: string; owner?: string; members: Member[]; children?: React.ReactNode }) {
  const { t } = await i18n();
  return (
    <form className="row" style={{ marginBottom: 12 }}>
      <input type="search" name="q" defaultValue={q} placeholder={t.common.search} aria-label={t.search.title} style={{ width: 240 }} />
      <select name="owner" defaultValue={owner ?? ''} aria-label={t.common.owner}>
        <option value="">{t.common.allOwners}</option>
        <option value="me">{t.common.mine}</option>
        {members.map((m) => <option key={m.email} value={m.email}>{m.name ?? m.email}</option>)}
      </select>
      {children}
      <button className="btn">{t.common.filter}</button>
    </form>
  );
}

export const PAGE_SIZE = 50;

export async function Pager({ page, total, params }: { page: number; total: number; params: Record<string, string | undefined> }) {
  const { t } = await i18n();
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages <= 1) return null;
  const href = (p: number) => '?' + new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([, v]) => v)) as Record<string, string>, page: String(p) });
  return (
    <div className="pager">
      <span className="muted">{t.common.pageOf(page, pages, total)}</span>
      {page > 1 && <Link className="btn btn-sm" href={href(page - 1)}>{t.common.previous}</Link>}
      {page < pages && <Link className="btn btn-sm" href={href(page + 1)}>{t.common.next}</Link>}
    </div>
  );
}
