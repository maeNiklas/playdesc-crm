export const TYPE_LABEL: Record<string, string> = { note: 'Anteckning', email: 'Mejl', call: 'Samtal', meeting: 'Möte' };
export const STATUS_LABEL: Record<string, string> = {
  prospect: 'Prospekt', customer: 'Kund', partner: 'Partner', churned: 'Före detta kund', other: 'Övrigt',
};

export function money(n: number | string | null | undefined, currency = 'SEK') {
  if (n === null || n === undefined || n === '') return '–';
  return new Intl.NumberFormat('sv-SE', { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(n));
}

export function date(d: string | null | undefined) {
  if (!d) return '–';
  return new Intl.DateTimeFormat('sv-SE', { dateStyle: 'medium', timeZone: 'Europe/Stockholm' }).format(new Date(d));
}

export function dateTime(d: string | null | undefined) {
  if (!d) return '–';
  return new Intl.DateTimeFormat('sv-SE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Stockholm' }).format(new Date(d));
}

/** Dagens datum (YYYY-MM-DD) i svensk tid. */
export function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(new Date());
}

export function personName(c: { first_name?: string | null; last_name?: string | null; email?: string | null }) {
  return [c.first_name, c.last_name].filter(Boolean).join(' ').trim() || c.email || 'Namnlös';
}

export function initials(s: string) {
  return s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '?';
}

const PALETTE = ['#2563eb', '#16a34a', '#d97706', '#9333ea', '#db2777', '#0891b2', '#dc2626', '#4f46e5'];
export function colorFor(s: string) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}
