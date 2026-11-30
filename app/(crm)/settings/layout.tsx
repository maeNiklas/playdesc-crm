import { requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { SettingsNav } from './SettingsNav';

/** Inställningar: undermeny till vänster, vald sida till höger. */
export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const [{ me }, { t }] = await Promise.all([requireMember(), i18n()]);
  return <>
    <div className="page-head"><div><h1>{t.settings.title}</h1></div></div>
    <div className="settings">
      <SettingsNav isAdmin={me.role === 'admin'} />
      <div className="settings-body">{children}</div>
    </div>
  </>;
}
