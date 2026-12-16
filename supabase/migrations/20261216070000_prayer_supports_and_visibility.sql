alter table public.prayers
  add column if not exists church_id uuid references public.churches(id) on delete set null,
  add column if not exists is_public boolean default true;

update public.prayers
set is_public = true
where is_public is null;

alter table public.prayers
  alter column is_public set default true,
  alter column is_public set not null;

create index if not exists prayers_church_id_idx
  on public.prayers (church_id);

create or replace function public.is_confirmed_church_member(target_church_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.church_memberships as memberships
    where memberships.user_id = (select auth.uid())
      and memberships.church_id = target_church_id
      and memberships.status = 'confirmed'
  );
$$;

revoke all on function public.is_confirmed_church_member(uuid)
from public, anon, authenticated;
grant execute on function public.is_confirmed_church_member(uuid)
to anon, authenticated;

drop policy if exists "prayers_select_public" on public.prayers;
drop policy if exists "prayers_select_public_or_same_church" on public.prayers;
create policy "prayers_select_public_or_same_church"
on public.prayers
for select
to anon, authenticated
using (
  is_public is true
  or public.is_confirmed_church_member(church_id)
);

drop policy if exists "prayers_insert_authenticated" on public.prayers;
create policy "prayers_insert_authenticated"
on public.prayers
for insert
to authenticated
with check (
  (church_id is null and is_public is true)
  or public.is_confirmed_church_member(church_id)
);

create table if not exists public.prayer_supports (
  id uuid primary key default gen_random_uuid(),
  prayer_request_id uuid not null references public.prayers(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint prayer_supports_prayer_user_unique unique (prayer_request_id, user_id)
);

create index if not exists prayer_supports_user_id_idx
  on public.prayer_supports (user_id);

alter table public.prayer_supports enable row level security;
revoke all on table public.prayer_supports from public, anon, authenticated;
grant select, insert on table public.prayer_supports to authenticated;

drop policy if exists "prayer_supports_select_own" on public.prayer_supports;
create policy "prayer_supports_select_own"
on public.prayer_supports
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "prayer_supports_insert_own" on public.prayer_supports;
create policy "prayer_supports_insert_own"
on public.prayer_supports
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.prayers
    where prayers.id = prayer_request_id
  )
);

create or replace function public.increment_prayer_count_on_support()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.prayers
  set prayer_count = coalesce(prayer_count, 0) + 1
  where id = new.prayer_request_id;

  return new;
end;
$$;

drop trigger if exists prayer_supports_increment_count on public.prayer_supports;
create trigger prayer_supports_increment_count
after insert on public.prayer_supports
for each row
execute function public.increment_prayer_count_on_support();

revoke all on function public.increment_prayer_count(uuid)
from public, anon, authenticated;
