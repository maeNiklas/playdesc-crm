import { requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { BrandLogo } from '@/app/components/BrandLogo';
import { LanguageSwitch } from '@/app/components/I18n';
import { SideToggle } from '@/app/components/SideToggle';
import Link from 'next/link';
import { Crumb, Nav } from './_parts/Nav';

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const [{ me }, { t }] = await Promise.all([requireMember(), i18n()]);
  return (
    <div className="app">
      <aside className="side">
        <div className="ws"><span className="ws-brand"><BrandLogo height={30} /></span><SideToggle /></div>
        <Nav isAdmin={me.role === 'admin'} />
        <div className="side-foot">
          <Link className="nav" href="/mailboxes" title={t.mail.nav}><span className="ico" style={{ background: '#475569' }}>@</span><span className="nav-text">{t.mail.nav}</span></Link>
          <div className="muted side-email" title={me.email}>{me.name ?? me.email}</div>
          <LanguageSwitch className="side-lang" />
          <form action="/auth/signout" method="post">
            <button className="btn side-signout" style={{ width: '100%' }} title={t.nav.signOut}><span className="nav-text">{t.nav.signOut}</span><span className="side-mini" aria-hidden="true">⎋</span></button>
          </form>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <Crumb />
          <form action="/search" role="search" className="pill topsearch">
            <span className="faint" aria-hidden="true">⌕</span>
            <input type="search" name="q" placeholder={t.nav.searchPlaceholder} aria-label={t.search.title} />
          </form>
        </header>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
