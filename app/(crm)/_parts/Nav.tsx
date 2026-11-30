'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconBuilding, IconCheck, IconCog, IconColumns, IconHome, IconUpload, IconUser } from '@/app/components/icons';
import { useI18n } from '@/app/components/I18n';

export function Nav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const { t } = useI18n();
  const items = [
    { href: '/', label: t.nav.home, Icon: IconHome },
    { href: '/companies', label: t.nav.companies, Icon: IconBuilding },
    { href: '/contacts', label: t.nav.contacts, Icon: IconUser },
    { href: '/deals', label: t.nav.deals, Icon: IconColumns },
    { href: '/tasks', label: t.nav.tasks, Icon: IconCheck },
    { href: '/import', label: t.nav.import, Icon: IconUpload },
    ...(isAdmin ? [{ href: '/settings', label: t.nav.settings, Icon: IconCog }] : []),
  ];
  return (
    <nav style={{ display: 'contents' }}>
      {items.map(({ href, label, Icon }) => {
        const active = href === '/' ? path === '/' : path.startsWith(href);
        return (
          <Link key={href} href={href} className="nav" aria-current={active ? 'page' : undefined} title={label}>
            <Icon /><span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
