'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { SETTINGS } from '../settings/SettingsNav';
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
];

const isActive = (href: string, path: string) => (href === '/' ? path === '/' : path === href || path.startsWith(href + '/'));

function MainNav({ isAdmin }: { isAdmin: boolean }) {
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
      : path.startsWith('/settings')
        ? (SETTINGS.flatMap((g) => g.items).find((i) => path.startsWith(i.href)) ?? { color: '#6b7280', letter: '⚙', label: (d: Dict) => d.settings.title })
        : null);
  if (!item) return <span />;
  return <div className="crumb"><span className="ico" style={{ background: item.color }}>{item.letter}</span>{item.label(t)}</div>;
}

/** Knappen längst ner till vänster i sidomenyn. */
export function SettingsLink({ label }: { label: string }) {
  const path = usePathname();
  return (
    <Link href="/settings" className="nav" aria-current={path.startsWith('/settings') ? 'page' : undefined} title={label}>
      <span className="ico" style={{ background: '#6b7280' }}>⚙</span><span className="nav-text">{label}</span>
    </Link>
  );
}

const BACK_KEY = 'pd-crm-back';

/** Inställningsmenyn som ersätter huvudmenyn när man är i Settings. Pilen går tillbaka dit man var. */
function SettingsMenu({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const { t } = useI18n();
  const [back, setBack] = useState('/');
  useEffect(() => { try { setBack(sessionStorage.getItem(BACK_KEY) || '/'); } catch { /* privat läge */ } }, []);
  return <>
    <nav className="navgroup" aria-label={t.settings.title}>
      <Link href={back} className="nav side-back" title={t.settings.back}>
        <span className="ico back-ico" aria-hidden="true">←</span><span className="nav-text">{t.settings.title}</span>
      </Link>
    </nav>
    {SETTINGS.filter((g) => !g.admin || isAdmin).map((g) => (
      <nav key={g.label(t)} className="navgroup" aria-label={g.label(t)}>
        <div className="navlabel">{g.label(t)}</div>
        {g.items.map((i) => (
          <Link key={i.href} href={i.href} className="nav" aria-current={path.startsWith(i.href) ? 'page' : undefined} title={i.label(t)}>
            <span className="ico" style={{ background: i.color }}>{i.letter}</span><span className="nav-text">{i.label(t)}</span>
          </Link>
        ))}
      </nav>
    ))}
  </>;
}

/** Sidomenyn: huvudmenyn, eller inställningsmenyn när man är i Settings. Kommer ihåg senaste sida utanför Settings. */
export function Nav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const search = useSearchParams();
  const inSettings = path.startsWith('/settings');
  useEffect(() => {
    if (inSettings) return;
    const q = search.toString();
    try { sessionStorage.setItem(BACK_KEY, path + (q ? `?${q}` : '')); } catch { /* privat läge */ }
  }, [inSettings, path, search]);
  return inSettings ? <SettingsMenu isAdmin={isAdmin} /> : <MainNav isAdmin={isAdmin} />;
}

/** Knappen längst ner till vänster döljs i Settings (där ersätts menyn). */
export function SettingsFootLink({ label }: { label: string }) {
  const path = usePathname();
  if (path.startsWith('/settings')) return null;
  return <SettingsLink label={label} />;
}
