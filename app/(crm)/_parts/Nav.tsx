'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconBuilding, IconCheck, IconCog, IconColumns, IconHome, IconUpload, IconUser } from '@/app/components/icons';

const ITEMS = [
  { href: '/', label: 'Översikt', Icon: IconHome },
  { href: '/companies', label: 'Bolag', Icon: IconBuilding },
  { href: '/contacts', label: 'Kontakter', Icon: IconUser },
  { href: '/deals', label: 'Affärer', Icon: IconColumns },
  { href: '/tasks', label: 'Uppgifter', Icon: IconCheck },
  { href: '/import', label: 'Importera', Icon: IconUpload },
];

export function Nav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const items = isAdmin ? [...ITEMS, { href: '/settings', label: 'Inställningar', Icon: IconCog }] : ITEMS;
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
