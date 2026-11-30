'use client';

import { createContext, useContext, useMemo, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { DICTS, formatter, LOCALES, type Locale } from '@/lib/i18n';
import { setLanguage } from '@/app/i18n-actions';

const Ctx = createContext<Locale>('en');

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <Ctx.Provider value={locale}>{children}</Ctx.Provider>;
}

/** Översättningar och formattering för klientkomponenter. */
export function useI18n() {
  const locale = useContext(Ctx);
  return useMemo(() => ({ locale, t: DICTS[locale], f: formatter(locale) }), [locale]);
}

export function LanguageSwitch({ className }: { className?: string }) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <select className={className} value={locale} disabled={pending} aria-label={t.common.language}
      onChange={(e) => { const v = e.target.value; start(async () => { await setLanguage(v); router.refresh(); }); }}>
      {LOCALES.map((l) => <option key={l} value={l}>{DICTS[l].langName}</option>)}
    </select>
  );
}
