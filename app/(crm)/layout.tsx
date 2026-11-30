import { requireMember } from '@/lib/auth';
import { Nav } from './_parts/Nav';

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const { me } = await requireMember();
  return (
    <div className="app">
      <aside className="side">
        <div className="brand"><span className="brand-mark">pd</span><span>playdesc CRM</span></div>
        <Nav isAdmin={me.role === 'admin'} />
        <div className="side-foot">
          <span className="muted" title={me.email} style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{me.name ?? me.email}</span>
          <form action="/auth/signout" method="post"><button className="linkbtn" style={{ color: 'var(--muted)' }}>Logga ut</button></form>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <form action="/search" role="search">
            <input type="search" name="q" placeholder="Sök bolag, kontakter, affärer…" aria-label="Sök" />
          </form>
        </header>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
