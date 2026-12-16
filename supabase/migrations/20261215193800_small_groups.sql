create table if not exists public.small_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  description text not null check (char_length(btrim(description)) between 1 and 3000),
  category text not null check (
    category in (
      'Grupa Domowa',
      'Męska',
      'Kobieca',
      'Młodzieżowa',
      'Dla Małżeństw',
      'Pasje / Wolontariat'
    )
  ),
  meeting_time text not null check (char_length(btrim(meeting_time)) between 1 and 160),
  location text not null check (char_length(btrim(location)) between 1 and 160),
  city text not null check (char_length(btrim(city)) between 1 and 100),
  contact_info text not null check (char_length(btrim(contact_info)) between 1 and 500),
  created_at timestamptz not null default now(),
  created_by uuid not null default auth.uid()
    references auth.users (id) on delete cascade
);

create index if not exists small_groups_created_at_idx
  on public.small_groups (created_at desc);
create index if not exists small_groups_city_idx
  on public.small_groups (city);
create index if not exists small_groups_category_idx
  on public.small_groups (category);

alter table public.small_groups enable row level security;

grant usage on schema public to anon, authenticated;
grant select on table public.small_groups to anon, authenticated;
grant insert on table public.small_groups to authenticated;

drop policy if exists "small_groups_select_public" on public.small_groups;
create policy "small_groups_select_public"
on public.small_groups
for select
to anon, authenticated
using (true);

drop policy if exists "small_groups_insert_authenticated" on public.small_groups;
create policy "small_groups_insert_authenticated"
on public.small_groups
for insert
to authenticated
with check (created_by = (select auth.uid()));
