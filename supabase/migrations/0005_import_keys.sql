-- Skiftlägesoberoende nyckel för bolagsnamn, så att importen kan hitta dubbletter i stora mängder snabbt.
alter table public.companies add column name_key text generated always as (lower(trim(name))) stored;
create index companies_name_key_idx on public.companies (name_key);
create index if not exists contacts_email_idx on public.contacts (email);
