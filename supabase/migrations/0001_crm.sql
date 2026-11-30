-- playdesc CRM – grundschema. En arbetsyta (Mindwile internt), åtkomst styrs av tabellen members.
-- All dataåtkomst sker på servern med service role efter att medlemskap kontrollerats; RLS är på utan
-- policyer så att den publika anon-nyckeln inte kan läsa något.

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

create table public.members (
  email text primary key check (email = lower(email)),
  name text,
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz not null default now()
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  domain text,
  org_number text,
  industry text,
  employees integer check (employees is null or employees >= 0),
  city text,
  country text,
  phone text,
  linkedin_url text,
  owner_email text references public.members(email) on update cascade on delete set null,
  status text not null default 'prospect' check (status in ('prospect', 'customer', 'partner', 'churned', 'other')),
  notes text,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index companies_domain_key on public.companies (lower(domain)) where domain is not null and domain <> '';
create index companies_name_trgm on public.companies using gin (name gin_trgm_ops);
create index companies_owner_idx on public.companies (owner_email);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies(id) on delete set null,
  first_name text,
  last_name text,
  email text,
  phone text,
  title text,
  linkedin_url text,
  owner_email text references public.members(email) on update cascade on delete set null,
  notes text,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (coalesce(trim(first_name), '') <> '' or coalesce(trim(last_name), '') <> '' or coalesce(trim(email), '') <> '')
);
create unique index contacts_email_key on public.contacts (lower(email)) where email is not null and email <> '';
create index contacts_company_idx on public.contacts (company_id);
create index contacts_name_trgm on public.contacts using gin ((coalesce(first_name, '') || ' ' || coalesce(last_name, '')) gin_trgm_ops);

create table public.stages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  position integer not null,
  probability integer not null default 0 check (probability between 0 and 100),
  kind text not null default 'open' check (kind in ('open', 'won', 'lost')),
  created_at timestamptz not null default now()
);

insert into public.stages (name, position, probability, kind) values
  ('Kvalificering', 1, 10, 'open'),
  ('Behovsanalys', 2, 25, 'open'),
  ('Offert', 3, 50, 'open'),
  ('Förhandling', 4, 75, 'open'),
  ('Vunnen', 5, 100, 'won'),
  ('Förlorad', 6, 0, 'lost');

create table public.deals (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  company_id uuid references public.companies(id) on delete set null,
  contact_id uuid references public.contacts(id) on delete set null,
  stage_id uuid not null references public.stages(id),
  amount numeric(14, 2) check (amount is null or amount >= 0),
  currency text not null default 'SEK',
  close_date date,
  owner_email text references public.members(email) on update cascade on delete set null,
  lost_reason text,
  notes text,
  closed_at timestamptz,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index deals_stage_idx on public.deals (stage_id);
create index deals_company_idx on public.deals (company_id);
create index deals_owner_idx on public.deals (owner_email);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('note', 'email', 'call', 'meeting')),
  subject text,
  body text,
  occurred_at timestamptz not null default now(),
  company_id uuid references public.companies(id) on delete cascade,
  contact_id uuid references public.contacts(id) on delete cascade,
  deal_id uuid references public.deals(id) on delete cascade,
  author_email text,
  created_at timestamptz not null default now()
);
create index activities_company_idx on public.activities (company_id, occurred_at desc);
create index activities_contact_idx on public.activities (contact_id, occurred_at desc);
create index activities_deal_idx on public.activities (deal_id, occurred_at desc);
create index activities_recent_idx on public.activities (occurred_at desc);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) > 0),
  notes text,
  due_date date,
  done_at timestamptz,
  assignee_email text references public.members(email) on update cascade on delete set null,
  company_id uuid references public.companies(id) on delete cascade,
  contact_id uuid references public.contacts(id) on delete cascade,
  deal_id uuid references public.deals(id) on delete cascade,
  created_by text,
  created_at timestamptz not null default now()
);
create index tasks_open_idx on public.tasks (assignee_email, due_date) where done_at is null;

-- updated_at hålls aktuell automatiskt
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger companies_touch before update on public.companies for each row execute function public.touch_updated_at();
create trigger contacts_touch before update on public.contacts for each row execute function public.touch_updated_at();
create trigger deals_touch before update on public.deals for each row execute function public.touch_updated_at();

-- closed_at sätts när en affär flyttas till vunnen/förlorad och nollställs när den öppnas igen
create or replace function public.deals_closed_at() returns trigger language plpgsql as $$
declare k text;
begin
  select kind into k from public.stages where id = new.stage_id;
  if k in ('won', 'lost') then
    if tg_op = 'INSERT' or new.stage_id is distinct from old.stage_id or new.closed_at is null then
      new.closed_at = coalesce(case when tg_op = 'UPDATE' and new.stage_id = old.stage_id then old.closed_at end, now());
    end if;
  else
    new.closed_at = null;
  end if;
  return new;
end $$;
create trigger deals_closed before insert or update of stage_id on public.deals for each row execute function public.deals_closed_at();

alter table public.members enable row level security;
alter table public.companies enable row level security;
alter table public.contacts enable row level security;
alter table public.stages enable row level security;
alter table public.deals enable row level security;
alter table public.activities enable row level security;
alter table public.tasks enable row level security;
