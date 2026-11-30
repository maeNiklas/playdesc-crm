-- Flera mejlkorgar (Gmail / Microsoft 365) per användare. Mejl med kända kontakter synkas in som aktiviteter.
-- Token lagras krypterade (lib/crypto.ts) och läses bara av servern.
create table public.mailboxes (
  id uuid primary key default gen_random_uuid(),
  user_email text not null references public.members(email) on update cascade on delete cascade,
  provider text not null check (provider in ('google', 'microsoft')),
  address text not null check (address = lower(address)),
  refresh_token_enc text not null,
  access_token_enc text,
  access_expires_at timestamptz,
  sync_enabled boolean not null default true,
  synced_until timestamptz,
  last_sync_at timestamptz,
  last_error text,
  synced_count integer not null default 0,
  connected_at timestamptz not null default now(),
  unique (address)
);
create index mailboxes_user_idx on public.mailboxes (user_email);
alter table public.mailboxes enable row level security;

-- Varje mejl loggas en gång (Message-ID), även om det finns i flera korgar.
alter table public.activities add column external_id text;
alter table public.activities add column mailbox_id uuid references public.mailboxes(id) on delete set null;
alter table public.activities add column direction text check (direction in ('in', 'out'));
alter table public.activities add constraint activities_external_key unique (external_id);
