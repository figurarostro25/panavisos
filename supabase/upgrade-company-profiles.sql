-- Additive, backward-compatible. No existing profile/listing is modified.
begin;
create table if not exists public.company_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default false,
  name text check (char_length(name) <= 100),
  description text check (char_length(description) <= 700),
  industry text check (char_length(industry) <= 100),
  location text check (char_length(location) <= 120),
  logo_url text check (char_length(logo_url) <= 1000),
  cover_url text check (char_length(cover_url) <= 1000),
  website_url text check (char_length(website_url) <= 1000),
  updated_at timestamptz not null default now(),
  check (not enabled or (name is not null and char_length(trim(name)) > 0))
);
alter table public.company_profiles enable row level security;
-- All reads and writes go through allowlisted, authorized server endpoints.
revoke all on public.company_profiles from public, anon, authenticated;
grant select, insert, update, delete on public.company_profiles to service_role;
commit;
