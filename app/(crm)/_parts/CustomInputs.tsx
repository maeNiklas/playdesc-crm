'use client';

import { useI18n } from '@/app/components/I18n';
import type { CustomField } from '@/lib/fields';

/** Inmatningsfält för egna attribut (namn "cf_<nyckel>"). "__custom" talar om för servern att fälten finns med. */
export function CustomInputs({ fields, values }: { fields: CustomField[]; values?: Record<string, unknown> | null }) {
  const { t } = useI18n();
  if (!fields.length) return null;
  return <>
    <input type="hidden" name="__custom" value="1" />
    {fields.map((f) => {
      const v = values?.[f.key];
      const name = `cf_${f.key}`;
      const def = v === null || v === undefined ? '' : String(v);
      if (f.type === 'boolean') return (
        <label key={f.key} className="row" style={{ alignSelf: 'end', color: 'var(--ink)', fontSize: 14, fontWeight: 400 }}>
          <input type="checkbox" name={name} defaultChecked={v === true} /> {f.label}
        </label>
      );
      if (f.type === 'select') return (
        <label key={f.key}>{f.label}
          <select name={name} defaultValue={def}>
            <option value="">{t.common.none}</option>
            {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </label>
      );
      if (f.type === 'textarea') return <label key={f.key} className="wide">{f.label}<textarea name={name} defaultValue={def} /></label>;
      const type = f.type === 'number' ? 'text' : f.type === 'url' ? 'text' : f.type;
      return <label key={f.key}>{f.label}<input name={name} type={type} inputMode={f.type === 'number' ? 'decimal' : undefined} defaultValue={def} /></label>;
    })}
  </>;
}
