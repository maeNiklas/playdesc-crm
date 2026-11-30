import { requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { LanguageSwitch } from '@/app/components/I18n';
import { Nav } from './_parts/Nav';

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const [{ me }, { t }] = await Promise.all([requireMember(), i18n()]);
  return (
    <div className="app">
      <aside className="side">
        <div className="brand"><span className="brand-mark">pd</span><span>{t.appName}</span></div>
        <Nav isAdmin={me.role === 'admin'} />
        <div className="side-foot">
          <span className="muted" title={me.email} style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{me.name ?? me.email}</span>
          <LanguageSwitch className="small" />
          <form action="/auth/signout" method="post"><button className="linkbtn" style={{ color: 'var(--muted)' }}>{t.nav.signOut}</button></form>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <form action="/search" role="search">
            <input type="search" name="q" placeholder={t.nav.searchPlaceholder} aria-label={t.search.title} />
          </form>
        </header>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
