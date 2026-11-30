// Ren logik för mejlsynk: tolka adressfält och korta ner mejltext. Inga beroenden – testas i parse.test.ts.

/** Plockar ut e-postadresser ur ett adressfält ("Anna <anna@x.se>, b@y.se"). Gemener, unika. */
export function addresses(header: string | null | undefined): string[] {
  const found = String(header ?? '').match(/[A-Z0-9._%+'-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? [];
  return [...new Set(found.map((a) => a.toLowerCase()))];
}

/** Tar bort citerade tidigare mejl och signaturavgränsare, och kortar texten. */
export function stripQuoted(text: string | null | undefined, max = 4000): string {
  let s = String(text ?? '').replace(/\r\n/g, '\n');
  const markers = [
    /\n[ \t]*On .{1,200}wrote:\s*\n/i,
    /\n[ \t]*Den .{1,200}skrev.{0,200}:\s*\n/i,
    /\n[ \t]*-{2,}\s*(Original Message|Ursprungligt meddelande|Forwarded message|Vidarebefordrat meddelande)\s*-{2,}/i,
    /\n[ \t]*_{8,}\s*\n/,
    /\n[ \t]*(From|Från):\s.+\n[ \t]*(Sent|Skickat|Date|Datum):/i,
  ];
  for (const m of markers) {
    const i = s.search(m);
    if (i > 0) s = s.slice(0, i);
  }
  s = s.split('\n').filter((l) => !/^\s*>/.test(l)).join('\n');
  s = s.replace(/\n{3,}/g, '\n\n').trim();
  return s.length > max ? s.slice(0, max).trimEnd() + '…' : s;
}

export type MailMessage = {
  /** Leverantörens id (för att hämta hela mejlet). */
  providerId: string;
  /** RFC Message-ID, används för att inte logga samma mejl två gånger. */
  messageId: string | null;
  from: string[]; to: string[]; cc: string[];
  subject: string | null;
  date: string;
  body: string | null;
};

export type ContactRef = { id: string; company_id: string | null };

/**
 * Avgör om ett mejl ska loggas och på vilken kontakt. Egna adresser räknas inte som kontakter.
 * Utgående mejl kopplas till första mottagaren som är kontakt, inkommande till avsändaren.
 */
export function matchMessage(m: MailMessage, contacts: Map<string, ContactRef>, own: Set<string>) {
  const outgoing = m.from.some((a) => own.has(a));
  const order = outgoing ? [...m.to, ...m.cc] : [...m.from, ...m.to, ...m.cc];
  for (const a of order) {
    if (own.has(a)) continue;
    const c = contacts.get(a);
    if (c) return { contact: c, direction: (outgoing ? 'out' : 'in') as 'in' | 'out' };
  }
  return null;
}
