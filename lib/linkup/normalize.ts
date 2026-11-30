// Tolkar LinkupAPI-svar till CRM:ets fält. Fältnamnen varierar mellan actions, därför flera alternativ.

export type LinkedInPerson = {
  name: string; first_name: string | null; last_name: string | null; title: string | null;
  company: string | null; location: string | null; linkedin_url: string | null; email: string | null;
};
export type LinkedInCompany = {
  name: string | null; description: string | null; industry: string | null; employees: number | null;
  website: string | null; domain: string | null; linkedin_url: string | null; city: string | null; country: string | null; phone: string | null;
};

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
const num = (v: unknown) => {
  if (typeof v === 'number') return v > 0 ? Math.round(v) : null;
  const m = String(v ?? '').replace(/[\s,]/g, '').match(/\d+/);
  return m ? Number(m[0]) : null;
};

/** Hittar listan med resultat i ett svar oavsett vad den heter. */
export function rowsOf(d: any): any[] {
  if (Array.isArray(d)) return d;
  if (!d || typeof d !== 'object') return [];
  for (const k of ['results', 'items', 'profiles', 'people', 'employees', 'companies', 'connections', 'data', 'elements']) {
    if (Array.isArray(d[k])) return d[k];
  }
  return [];
}

export function toPerson(r: any): LinkedInPerson {
  const first = str(r?.first_name) ?? str(r?.firstName);
  const last = str(r?.last_name) ?? str(r?.lastName);
  const name = str(r?.name) ?? str(r?.full_name) ?? ([first, last].filter(Boolean).join(' ') || null);
  const pid = str(r?.public_identifier) ?? str(r?.identifier) ?? str(r?.public_id);
  let f = first, l = last;
  if (!f && !l && name) { const parts = name.split(/\s+/); f = parts.shift() ?? null; l = parts.join(' ') || null; }
  const exp = Array.isArray(r?.experience) ? r.experience[0] : Array.isArray(r?.positions) ? r.positions[0] : null;
  return {
    name: name ?? 'Unknown', first_name: f, last_name: l,
    title: str(r?.job_title) ?? str(r?.title) ?? str(exp?.title) ?? str(r?.headline) ?? str(r?.occupation) ?? str(r?.position),
    company: str(r?.company_name) ?? str(r?.current_company) ?? str(r?.company) ?? str(exp?.company_name) ?? str(exp?.company),
    location: str(r?.location) ?? str(r?.geo_location),
    linkedin_url: str(r?.profile_url) ?? str(r?.linkedin_url) ?? str(r?.url) ?? (pid ? `https://www.linkedin.com/in/${pid}/` : null),
    email: str(r?.email) ?? str(r?.email_address) ?? (Array.isArray(r?.emails) ? str(r.emails[0]?.email ?? r.emails[0]) : null),
  };
}

export function toCompany(r: any): LinkedInCompany {
  const website = str(r?.website) ?? str(r?.website_url) ?? str(r?.company_website);
  const hq = r?.headquarters ?? r?.hq ?? r?.headquarter ?? {};
  return {
    name: str(r?.name) ?? str(r?.company_name),
    description: str(r?.description) ?? str(r?.about) ?? str(r?.tagline),
    industry: str(r?.industry) ?? (Array.isArray(r?.industries) ? str(r.industries[0]) : null) ?? str(r?.sector),
    employees: num(r?.employee_count ?? r?.staff_count ?? r?.employees ?? r?.company_size_on_linkedin ?? r?.employees_count),
    website, domain: str(r?.domain) ?? str(r?.company_domain),
    linkedin_url: str(r?.linkedin_url) ?? str(r?.company_url) ?? str(r?.url) ?? str(r?.profile_url),
    city: str(r?.city) ?? str(hq?.city), country: str(r?.country) ?? str(hq?.country),
    phone: str(r?.phone),
  };
}

/** Hittar en e-postadress och dess status i svaret från find_email/validate_email. */
export function emailOf(d: any): { email: string | null; status: string | null } {
  const e = str(d?.email) ?? str(d?.email_address) ?? str(d?.result?.email) ?? (Array.isArray(d?.emails) ? str(d.emails[0]?.email ?? d.emails[0]) : null);
  const s = str(d?.status) ?? str(d?.result) ?? str(d?.verification) ?? (typeof d?.valid === 'boolean' ? (d.valid ? 'valid' : 'invalid') : null)
    ?? (typeof d?.is_valid === 'boolean' ? (d.is_valid ? 'valid' : 'invalid') : null);
  return { email: e, status: s };
}
