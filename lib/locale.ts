import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { DEFAULT_LOCALE, DICTS, formatter, isLocale, LOCALE_COOKIE, type Locale } from './i18n';

/** Användarens språk (cookie), engelska som standard. */
export const getLocale = cache(async (): Promise<Locale> => {
  const v = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(v) ? v : DEFAULT_LOCALE;
});

/** Översättningar och formattering för serverkod. */
export async function i18n() {
  const locale = await getLocale();
  return { locale, t: DICTS[locale], f: formatter(locale) };
}
