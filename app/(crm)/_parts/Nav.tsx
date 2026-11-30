'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/app/components/I18n';
import type { Dict } from '@/lib/i18n';

type Item = { href: string; label: (t: Dict) => string; color: string; letter: string };
type Group = { label: (t: Dict) => string; items: Item[]; admin?: boolean };

/** Menyn, grupperad som i Signal-appen. Används även för rubriken i toppfältet. */
export const GROUPS: Group[] = [
  { label: (t) => t.nav.groupSales, items: [
    { href: '/', label: (t) => t.nav.home, color: '#2563eb', letter: 'D' },
    { href: '/deals', label: (t) => t.nav.deals, color: '#7c3aed', letter: 'P' },
    { href: '/tasks', label: (t) => t.nav.tasks, color: '#22a06b', letter: '✓' },
  ] },
  { label: (t) => t.nav.groupDatabase, items: [
    { href: '/companies', label: (t) => t.nav.companies, color: '#0f766e', letter: 'B' },
    { href: '/contacts', label: (t) => t.nav.contacts, color: '#0369a1', letter: 'K' },
  ] },
  { label: (t) => t.nav.groupTools, items: [
    { href: '/import', label: (t) => t.nav.import, color: '#c2410c', letter: 'I' },
    { href: '/linkup', label: (t) => t.linkup.nav, color: '#0a66c2', letter: 'in' },
  ] },
  { label: (t) => t.nav.groupAdmin, admin: true, items: [
    { href: '/settings', label: (t) => t.nav.settings, color: '#111827', letter: '⚙' },
  ] },
];

const isActive = (href: string, path: string) => (href === '/' ? path === '/' : path === href || path.startsWith(href + '/'));

export function Nav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const { t } = useI18n();
  return <>
    {GROUPS.filter((g) => !g.admin || isAdmin).map((g) => (
      <nav key={g.label(t)} className="navgroup" aria-label={g.label(t)}>
        <div className="navlabel">{g.label(t)}</div>
        {g.items.map((i) => (
          <Link key={i.href} href={i.href} className="nav" aria-current={isActive(i.href, path) ? 'page' : undefined} title={i.label(t)}>
            <span className="ico" style={{ background: i.color }}>{i.letter}</span><span className="nav-text">{i.label(t)}</span>
          </Link>
        ))}
      </nav>
    ))}
  </>;
}

/** Sidrubrik i toppfältet: ikon + namn på avsnittet man står i. */
export function Crumb() {
  const path = usePathname();
  const { t } = useI18n();
  const item = GROUPS.flatMap((g) => g.items).find((i) => isActive(i.href, path))
    ?? (path.startsWith('/search') ? { color: '#475569', letter: '⌕', label: (d: Dict) => d.search.title }
      : path.startsWith('/mailboxes') ? { color: '#475569', letter: '@', label: (d: Dict) => d.mail.nav } : null);
  if (!item) return <span />;
  return <div className="crumb"><span className="ico" style={{ background: item.color }}>{item.letter}</span>{item.label(t)}</div>;
}
