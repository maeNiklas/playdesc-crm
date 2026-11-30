import { requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';

/** Inställningar: undermeny till vänster, vald sida till höger. */
export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const [, { t }] = await Promise.all([requireMember(), i18n()]);
  return <>
    <div className="page-head"><div><h1>{t.settings.title}</h1></div></div>
    <div className="settings-body">{children}</div>
  </>;
}
