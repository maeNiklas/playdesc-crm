/** Rensar en domän eller webbadress till "exempel.se". Tom sträng → null. */
export function normalizeDomain(input: string | null | undefined): string | null {
  let s = (input ?? '').trim().toLowerCase();
  if (!s) return null;
  s = s.replace(/^[a-z]+:\/\//, '').replace(/^www\./, '');
  s = s.split(/[/?#]/)[0]!.replace(/:\d+$/, '').replace(/\.$/, '');
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s) ? s : null;
}

/** Tom sträng → null, annars trimmad text. */
export function clean(v: unknown): string | null {
  const s = typeof v === 'string' ? v.trim() : '';
  return s ? s : null;
}

/** Tolkar "1 250 000", "1250000,50" eller "1.250.000" som tal. Tomt/ogiltigt → null. */
export function parseAmount(v: unknown): number | null {
  let s = String(v ?? '').replace(/[\s ]|kr|sek/gi, '');
  if (!s) return null;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '');
  s = s.replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
