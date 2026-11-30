/** Enkel CSV-tolk (RFC 4180): citattecken, radbrytningar i fält, komma eller semikolon som avgränsare. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, '');
  const firstLine = src.split(/\r?\n/, 1)[0] ?? '';
  const delim = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]!;
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i++; } else quoted = false;
      } else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

const ALIASES: Record<string, string[]> = {
  name: ['name', 'namn', 'company', 'företag', 'bolag', 'company name', 'företagsnamn', 'bolagsnamn'],
  domain: ['domain', 'domän', 'website', 'webbplats', 'hemsida', 'url', 'webb'],
  org_number: ['org_number', 'orgnr', 'organisationsnummer', 'org nr', 'org.nr'],
  industry: ['industry', 'bransch'],
  employees: ['employees', 'anställda', 'antal anställda'],
  city: ['city', 'stad', 'ort'],
  country: ['country', 'land'],
  phone: ['phone', 'telefon', 'tel', 'mobil', 'mobile'],
  linkedin_url: ['linkedin', 'linkedin_url', 'linkedin url'],
  first_name: ['first_name', 'first name', 'förnamn', 'firstname'],
  last_name: ['last_name', 'last name', 'efternamn', 'lastname'],
  email: ['email', 'e-post', 'epost', 'mejl', 'mail', 'e-mail'],
  title: ['title', 'titel', 'roll', 'job title', 'befattning'],
  company: ['company', 'företag', 'bolag', 'company name', 'företagsnamn'],
  notes: ['notes', 'anteckningar', 'kommentar', 'note'],
};

/** Matchar rubrikrad mot kända fält. Returnerar fältnamn → kolumnindex för de fält som efterfrågas. */
export function mapHeaders(header: string[], fields: string[]): Record<string, number> {
  const norm = header.map((h) => h.trim().toLowerCase());
  const out: Record<string, number> = {};
  for (const f of fields) {
    const idx = norm.findIndex((h) => (ALIASES[f] ?? [f]).includes(h));
    if (idx >= 0 && !Object.values(out).includes(idx)) out[f] = idx;
  }
  return out;
}
