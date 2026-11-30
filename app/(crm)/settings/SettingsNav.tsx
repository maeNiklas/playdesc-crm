'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/app/components/I18n';
import type { Dict } from '@/lib/i18n';

type Item = { href: string; label: (t: Dict) => string; color: string; letter: string };
type Group = { label: (t: Dict) => string; admin?: boolean; items: Item[] };

export const SETTINGS: Group[] = [
  { label: (t) => t.settings.groupAccount, items: [
    { href: '/settings/mailboxes', label: (t) => t.mail.nav, color: '#475569', letter: '@' },
    { href: '/settings/language', label: (t) => t.common.language, color: '#0891b2', letter: 'A' },
  ] },
  { label: (t) => t.settings.groupWorkspace, admin: true, items: [
    { href: '/settings/users', label: (t) => t.settings.users, color: '#111827', letter: 'U' },
    { href: '/settings/pipeline', label: (t) => t.settings.stages, color: '#7c3aed', letter: 'P' },
    { href: '/settings/attributes', label: (t) => t.fields.nav, color: '#0f766e', letter: '≡' },
  ] },
  { label: (t) => t.settings.groupTools, items: [
    { href: '/settings/import', label: (t) => t.nav.import, color: '#c2410c', letter: 'I' },
    { href: '/settings/linkup', label: (t) => t.linkup.nav, color: '#0a66c2', letter: 'in' },
  ] },
];

export function SettingsNav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const { t } = useI18n();
  return (
    <nav className="settings-nav" aria-label={t.settings.title}>
      {SETTINGS.filter((g) => !g.admin || isAdmin).map((g) => (
        <div key={g.label(t)} className="navgroup">
          <div className="navlabel">{g.label(t)}</div>
          {g.items.map((i) => (
            <Link key={i.href} href={i.href} className="nav" aria-current={path.startsWith(i.href) ? 'page' : undefined}>
              <span className="ico" style={{ background: i.color }}>{i.letter}</span><span>{i.label(t)}</span>
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}
