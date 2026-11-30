// Inställningsmenyns struktur. Visas i sidomenyn när man är i Settings (se _parts/Nav.tsx).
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
