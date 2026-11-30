// Fält som importen känner igen (ordningen spelar roll: tidigare fält får välja kolumn först, se mapHeaders).
export const IMPORT_FIELDS = {
  companies: ['name', 'domain', 'org_number', 'industry', 'employees', 'city', 'country', 'phone', 'linkedin_url', 'notes'],
  contacts: ['company', 'first_name', 'last_name', 'email', 'phone', 'title', 'linkedin_url', 'notes', 'name'],
} as const;

export const IMPORT_CHUNK = 500;

/** Gör om CSV-rader till objekt med kända fält, utifrån rubrikernas kolumnindex. */
export function rowsToRecords(data: string[][], map: Record<string, number>) {
  return data.map((r) => Object.fromEntries(Object.entries(map).map(([k, i]) => [k, r[i]?.trim() || null])) as Record<string, string | null>);
}
