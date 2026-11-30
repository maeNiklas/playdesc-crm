'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/app/components/I18n';
import { DICTS, LOCALES } from '@/lib/i18n';
import { setLanguage } from '@/app/i18n-actions';

/** Språkval som radioknappar. Valet sparas i webbläsaren (cookie) och gäller direkt. */
export function LanguagePicker() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="form" role="radiogroup" aria-label={t.common.language}>
      {LOCALES.map((l) => (
        <label key={l} className="row" style={{ color: 'var(--ink)', fontSize: 14, fontWeight: 400, cursor: 'pointer' }}>
          <input type="radio" name="lang" value={l} checked={locale === l} disabled={pending}
            onChange={() => start(async () => { await setLanguage(l); router.refresh(); })} />
          {DICTS[l].langName}
        </label>
      ))}
    </div>
  );
}
