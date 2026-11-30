import { requireMember } from '@/lib/auth';
import { i18n } from '@/lib/locale';
import { LanguagePicker } from './LanguagePicker';

export async function generateMetadata() { return { title: (await i18n()).t.common.language }; }

export default async function Language() {
  const [, { t }] = await Promise.all([requireMember(), i18n()]);
  return (
    <section className="card">
      <h2>{t.common.language}</h2>
      <p className="muted small" style={{ marginTop: 0 }}>{t.settings.languageHelp}</p>
      <LanguagePicker />
    </section>
  );
}
