/** Väljer avgränsare utifrån första raden: komma, semikolon (svensk Excel) eller tabb. Räknar bara utanför citattecken. */
export function detectDelimiter(firstLine: string): ',' | ';' | '\t' {
  const counts = { ',': 0, ';': 0, '\t': 0 };
  let quoted = false;
  for (const ch of firstLine) {
    if (ch === '"') quoted = !quoted;
    else if (!quoted && ch in counts) counts[ch as keyof typeof counts]++;
  }
  const best = (Object.entries(counts) as [',' | ';' | '\t', number][]).sort((a, b) => b[1] - a[1])[0]!;
  return best[1] > 0 ? best[0] : ',';
}

/** CSV-tolk (RFC 4180): citattecken, radbrytningar i fält, komma/semikolon/tabb som avgränsare. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, '');
  const delim = detectDelimiter(src.split(/\r?\n/, 1)[0] ?? '');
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

/** Normaliserar en rubrik: gemener, utan BOM/citat/skiljetecken, enkla mellanslag. "Company_Name *" → "company name". */
export function normalizeHeader(h: string) {
  return h.replace(/[﻿​"'`]/g, '').toLowerCase()
    .replace(/\(.*?\)/g, ' ').replace(/[_\-.:*/#]+/g, ' ').replace(/\s+/g, ' ').trim();
}

// Rubriker som känns igen (skrivs normaliserade). Täcker vanliga exporter från Excel, HubSpot, Attio, LinkedIn m.fl.
const ALIASES: Record<string, string[]> = {
  name: ['name', 'namn', 'company', 'company name', 'companyname', 'företag', 'företagsnamn', 'bolag', 'bolagsnamn',
    'organization', 'organisation', 'organization name', 'organisation name', 'organisationsnamn', 'account', 'account name',
    'kund', 'kundnamn', 'customer', 'customer name', 'firma', 'firmanamn', 'business name', 'legal name', 'record'],
  domain: ['domain', 'domän', 'company domain', 'company domain name', 'domain name', 'website', 'website url', 'web site',
    'webbplats', 'webbadress', 'hemsida', 'url', 'webb', 'web', 'homepage', 'site'],
  org_number: ['org number', 'orgnr', 'org nr', 'organisationsnummer', 'organisationsnr', 'organization number',
    'registration number', 'company number', 'vat', 'vat number', 'momsnummer'],
  industry: ['industry', 'bransch', 'sector', 'sektor', 'sni', 'category', 'kategori'],
  employees: ['employees', 'anställda', 'antal anställda', 'number of employees', 'employee count', 'headcount', 'company size', 'storlek'],
  city: ['city', 'stad', 'ort', 'postort', 'town', 'location', 'plats', 'kommun'],
  country: ['country', 'land', 'country region', 'country/region', 'nation'],
  phone: ['phone', 'phone number', 'telefon', 'telefonnummer', 'tel', 'mobil', 'mobile', 'mobile phone', 'mobilnummer', 'direct phone', 'work phone'],
  linkedin_url: ['linkedin', 'linkedin url', 'linkedin profile', 'linkedin profile url', 'linkedin company page', 'linkedin company url', 'linkedin page', 'profile url'],
  first_name: ['first name', 'firstname', 'förnamn', 'given name', 'fornamn'],
  last_name: ['last name', 'lastname', 'efternamn', 'surname', 'family name'],
  email: ['email', 'e mail', 'email address', 'e mail address', 'e post', 'epost', 'e postadress', 'epostadress', 'mejl', 'mejladress',
    'mail', 'mailadress', 'work email', 'business email'],
  title: ['title', 'titel', 'job title', 'jobtitle', 'roll', 'role', 'befattning', 'position', 'yrkestitel', 'headline'],
  company: ['company', 'company name', 'företag', 'företagsnamn', 'bolag', 'bolagsnamn', 'organization', 'organisation',
    'account', 'account name', 'arbetsgivare', 'employer', 'associated company', 'current company'],
  notes: ['notes', 'note', 'anteckningar', 'anteckning', 'kommentar', 'kommentarer', 'comment', 'comments', 'description', 'beskrivning'],
  // "name" för kontakter = fullständigt namn
};
const CONTACT_NAME = ['name', 'namn', 'full name', 'fullname', 'fullständigt namn', 'contact', 'contact name', 'kontakt', 'kontaktperson', 'person'];

/**
 * Matchar rubrikraden mot fälten (i given ordning; en kolumn används bara en gång).
 * `kind` avgör om "name" betyder bolagsnamn (companies) eller personnamn (contacts).
 */
export function mapHeaders(header: string[], fields: readonly string[], kind: 'companies' | 'contacts' = 'companies'): Record<string, number> {
  const norm = header.map(normalizeHeader);
  const out: Record<string, number> = {};
  const used = new Set<number>();
  const aliasesOf = (f: string) => (f === 'name' && kind === 'contacts' ? CONTACT_NAME : ALIASES[f] ?? [normalizeHeader(f)]);
  // Pass 1: exakta träffar. Pass 2: rubriker som innehåller ett alias, t.ex. "Company Name - Primary".
  for (const exact of [true, false]) {
    for (const f of fields) {
      if (f in out) continue;
      const aliases = aliasesOf(f);
      const idx = norm.findIndex((h, i) => !used.has(i) && (exact ? aliases.includes(h) : aliases.some((a) => a.length > 3 && h.includes(a))));
      if (idx >= 0) { out[f] = idx; used.add(idx); }
    }
  }
  return out;
}
