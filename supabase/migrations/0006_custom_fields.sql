-- Egna attribut på bolag och kontakter. Definitionerna ligger i custom_fields, värdena i jsonb-kolumnen custom.
create table public.custom_fields (
  id uuid primary key default gen_random_uuid(),
  object text not null check (object in ('companies', 'contacts')),
  key text not null check (key ~ '^[a-z][a-z0-9_]{0,39}$'),
  label text not null check (length(trim(label)) > 0),
  type text not null check (type in ('text', 'textarea', 'number', 'date', 'boolean', 'select', 'url', 'email')),
  options text[] not null default '{}',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (object, key)
);
alter table public.custom_fields enable row level security;

alter table public.companies add column custom jsonb not null default '{}'::jsonb;
alter table public.contacts add column custom jsonb not null default '{}'::jsonb;
