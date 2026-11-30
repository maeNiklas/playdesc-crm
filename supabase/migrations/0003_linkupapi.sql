-- Integrationer (t.ex. LinkupAPI). API-nyckeln lagras krypterad (AES-256-GCM, se lib/crypto.ts).
create table public.integrations (
  provider text primary key check (provider in ('linkupapi')),
  secret_enc text not null,
  secret_hint text,
  config jsonb not null default '{}'::jsonb,
  last_error text,
  connected_by text,
  updated_at timestamptz not null default now()
);
alter table public.integrations enable row level security;

-- LinkedIn-händelser (kontaktförfrågan, meddelande, profilbesök …) loggas som egen aktivitetstyp.
alter table public.activities drop constraint if exists activities_type_check;
alter table public.activities add constraint activities_type_check check (type in ('note', 'email', 'call', 'meeting', 'linkedin'));
