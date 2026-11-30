import { i18n } from '@/lib/locale';
import type { CustomField } from '@/lib/fields';

/** Visar egna attribut som rader i en <dl className="props">. Tomma värden visas som –. */
export async function CustomProps({ fields, values }: { fields: CustomField[]; values?: Record<string, unknown> | null }) {
  if (!fields.length) return null;
  const { t, f: fmt, locale } = await i18n();
  return <>
    {fields.map((f) => {
      const v = values?.[f.key];
      let out: React.ReactNode = '–';
      if (v !== null && v !== undefined && v !== '') {
        if (f.type === 'boolean') out = v ? t.fields.yes : t.fields.no;
        else if (f.type === 'date') out = fmt.date(String(v));
        else if (f.type === 'url') out = <a href={String(v)} target="_blank" rel="noreferrer">{String(v).replace(/^https?:\/\/(www\.)?/, '')}</a>;
        else if (f.type === 'email') out = <a href={`mailto:${v}`}>{String(v)}</a>;
        else if (f.type === 'number') out = new Intl.NumberFormat(locale === 'sv' ? 'sv-SE' : 'en-GB').format(Number(v));
        else out = <span style={{ whiteSpace: 'pre-wrap' }}>{String(v)}</span>;
      }
      return <div key={f.key} style={{ display: 'contents' }}><dt>{f.label}</dt><dd>{out}</dd></div>;
    })}
  </>;
}
