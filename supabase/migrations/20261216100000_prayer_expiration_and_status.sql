alter table public.prayers
  add column if not exists user_id uuid references auth.users(id) on delete set null,
  add column if not exists status text default 'active',
  add column if not exists expires_at timestamptz;

update public.prayers
set status = 'active'
where status is null;

update public.prayers
set expires_at = coalesce(expires_at, created_at + interval '30 days', now() + interval '30 days')
where expires_at is null;

alter table public.prayers
  alter column status set default 'active',
  alter column status set not null,
  alter column expires_at set default (now() + interval '30 days'),
  alter column expires_at set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'prayers_status_check'
      and conrelid = 'public.prayers'::regclass
  ) then
    alter table public.prayers
      add constraint prayers_status_check
      check (status in ('active', 'answered'));
  end if;
end
$$;

create index if not exists prayers_status_expiration_idx
  on public.prayers (status, expires_at);
create index if not exists prayers_user_id_idx
  on public.prayers (user_id);

revoke select on table public.prayers from public, anon, authenticated;
grant select (
  id,
  title,
  content,
  author_name,
  is_anonymous,
  created_at,
  prayer_count,
  church_id,
  is_public,
  status,
  expires_at
) on table public.prayers to anon, authenticated;

create or replace function public.get_my_prayer_ids()
returns table (prayer_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select prayers.id
  from public.prayers
  where prayers.user_id = (select auth.uid());
$$;

create or replace function public.get_my_prayers()
returns table (
  id uuid,
  title text,
  content text,
  author_name text,
  is_anonymous boolean,
  created_at timestamptz,
  prayer_count integer,
  church_id uuid,
  is_public boolean,
  status text,
  expires_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    prayers.id,
    prayers.title,
    prayers.content,
    prayers.author_name,
    prayers.is_anonymous,
    prayers.created_at,
    prayers.prayer_count,
    prayers.church_id,
    prayers.is_public,
    prayers.status,
    prayers.expires_at
  from public.prayers
  where prayers.user_id = (select auth.uid())
  order by prayers.created_at desc;
$$;

revoke all on function public.get_my_prayer_ids()
from public, anon, authenticated;
revoke all on function public.get_my_prayers()
from public, anon, authenticated;
grant execute on function public.get_my_prayer_ids()
to authenticated;
grant execute on function public.get_my_prayers()
to authenticated;

drop policy if exists "prayers_select_own" on public.prayers;
create policy "prayers_select_own"
on public.prayers
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "prayers_insert_authenticated" on public.prayers;
create policy "prayers_insert_authenticated"
on public.prayers
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and (
    (church_id is null and is_public is true)
    or public.is_confirmed_church_member(church_id)
  )
);

grant update (status, expires_at) on public.prayers to authenticated;

drop policy if exists "prayers_update_own" on public.prayers;
create policy "prayers_update_own"
on public.prayers
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
