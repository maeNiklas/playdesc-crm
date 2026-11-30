// Egna attribut: typer och tolkning av värden. Ren logik utan beroenden (testas i fields.test.ts).

export const FIELD_TYPES = ['text', 'textarea', 'number', 'date', 'boolean', 'select', 'url', 'email'] as const;
export type FieldType = (typeof FIELD_TYPES)[number];
export type FieldObject = 'companies' | 'contacts';
export type CustomField = { id: string; object: FieldObject; key: string; label: string; type: FieldType; options: string[]; position: number };

const RESERVED = new Set(['id', 'name', 'domain', 'email', 'phone', 'title', 'notes', 'owner', 'owner_email', 'company', 'company_id',
  'first_name', 'last_name', 'status', 'industry', 'employees', 'city', 'country', 'linkedin_url', 'org_number', 'custom', 'created_at', 'updated_at']);

/** Gör en nyckel av ett namn: "Antal kontor (SE)" → "antal_kontor_se". */
export function fieldKey(label: string) {
  let k = label.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
  if (!/^[a-z]/.test(k)) k = `f_${k}`.slice(0, 40);
  if (RESERVED.has(k)) k = `${k}_custom`.slice(0, 40);
  return k || 'field';
}

/** Tolkar ett inmatat/importerat värde. Tomt → null. Ogiltigt → { error }. */
export function parseValue(type: FieldType, raw: unknown, options: string[] = []): { value: string | number | boolean | null } | { error: true } {
  const s = typeof raw === 'string' ? raw.trim() : raw === undefined || raw === null ? '' : String(raw).trim();
  if (s === '') return { value: null };
  switch (type) {
    case 'number': {
      let n = s.replace(/[\s ]/g, '');
      if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(n)) n = n.replace(/\./g, '');
      const v = Number(n.replace(',', '.'));
      return Number.isFinite(v) ? { value: v } : { error: true };
    }
    case 'date': {
      const m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/) ?? null;
      const d = m ? new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!)) : new Date(s);
      return Number.isNaN(d.getTime()) ? { error: true } : { value: d.toISOString().slice(0, 10) };
    }
    case 'boolean': {
      if (/^(true|yes|ja|1|x|on|sant)$/i.test(s)) return { value: true };
      if (/^(false|no|nej|0|off|falskt)$/i.test(s)) return { value: false };
      return { error: true };
    }
    case 'select': {
      const hit = options.find((o) => o.toLowerCase() === s.toLowerCase());
      return hit ? { value: hit } : { error: true };
    }
    case 'email':
      return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s) ? { value: s.toLowerCase() } : { error: true };
    case 'url':
      return /^https?:\/\//i.test(s) ? { value: s } : /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(s) ? { value: `https://${s}` } : { error: true };
    default:
      return { value: s.slice(0, type === 'textarea' ? 10000 : 1000) };
  }
}

/** Tolkar alla egna fält ur ett objekt med råvärden (t.ex. { cf_size: "12" }). Ogiltiga värden samlas i `invalid`. */
export function parseCustom(fields: CustomField[], get: (key: string) => unknown) {
  const values: Record<string, string | number | boolean | null> = {};
  const invalid: string[] = [];
  for (const f of fields) {
    const r = parseValue(f.type, get(f.key), f.options);
    if ('error' in r) invalid.push(f.label); else values[f.key] = r.value;
  }
  return { values, invalid };
}
