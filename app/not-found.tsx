import Link from 'next/link';
import { i18n } from '@/lib/locale';

export default async function NotFound() {
  const { t } = await i18n();
  return (
    <main className="login">
      <h1>{t.notFound.title}</h1>
      <p className="muted">{t.notFound.text}</p>
      <Link href="/" className="btn">{t.notFound.back}</Link>
    </main>
  );
}
