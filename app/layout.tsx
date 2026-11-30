import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { getLocale } from '@/lib/locale';
import { I18nProvider } from './components/I18n';

const inter = Inter({ subsets: ['latin', 'latin-ext'], weight: ['400', '500', '600', '700'], variable: '--font-inter', display: 'swap' });

export const metadata: Metadata = { title: { default: 'playdesc CRM', template: '%s · playdesc CRM' }, description: 'playdesc CRM' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={inter.variable} suppressHydrationWarning>
      <head>
        {/* Sätt menyns läge (ihopfälld/utfälld) innan sidan ritas, så att den inte blinkar. */}
        <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('pd-crm-side')==='collapsed')document.documentElement.dataset.side='collapsed'}catch(e){}" }} />
      </head>
      <body><I18nProvider locale={locale}>{children}</I18nProvider></body>
    </html>
  );
}
