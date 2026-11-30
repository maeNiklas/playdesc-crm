// Supabase-nycklar: manuellt satta eller via Vercels Supabase-integration, med eller utan prefixet PLAYDESCCRM_.
// NEXT_PUBLIC-variabler måste skrivas ut med fullt namn – Next.js bäddar bara in sådana som refereras explicit.
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.NEXT_PUBLIC_PLAYDESCCRM_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_PLAYDESCCRM_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_PLAYDESCCRM_SUPABASE_PUBLISHABLE_KEY ??
  '';
export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
