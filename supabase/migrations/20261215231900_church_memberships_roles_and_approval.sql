alter table public.church_memberships
  add column if not exists church_role text not null default 'member';

alter table public.church_memberships
  alter column status set default 'pending';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'church_memberships_church_role_check'
      and conrelid = 'public.church_memberships'::regclass
  ) then
    alter table public.church_memberships
      add constraint church_memberships_church_role_check
      check (church_role in ('member', 'church_leader', 'church_admin'));
  end if;
end
$$;

insert into public.church_memberships (
  user_id,
  church_id,
  status,
  is_primary,
  church_role
)
select
  p.id,
  p.home_church_id,
  'pending',
  true,
  'member'
from public.profiles as p
where p.home_church_id is not null
  and not exists (
    select 1
    from public.church_memberships as existing
    where existing.user_id = p.id
  );

with ranked_primary_memberships as (
  select
    id,
    row_number() over (partition by user_id order by id) as position
  from public.church_memberships
  where is_primary is true
)
update public.church_memberships as memberships
set is_primary = false
from ranked_primary_memberships
where memberships.id = ranked_primary_memberships.id
  and ranked_primary_memberships.position > 1;

create unique index if not exists church_memberships_user_church_unique
  on public.church_memberships (user_id, church_id);
create unique index if not exists church_memberships_one_primary_per_user
  on public.church_memberships (user_id)
  where is_primary is true;
create index if not exists church_memberships_church_status_idx
  on public.church_memberships (church_id, status);

update public.profiles as profiles
set home_church_id = memberships.church_id
from public.church_memberships as memberships
where memberships.user_id = profiles.id
  and memberships.is_primary is true
  and profiles.home_church_id is distinct from memberships.church_id;

alter table public.church_memberships enable row level security;
grant usage on schema public to authenticated;

do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'church_memberships'
  loop
    execute format(
      'drop policy %I on public.church_memberships',
      existing_policy.policyname
    );
  end loop;
end
$$;

revoke all on table public.church_memberships from public, anon, authenticated;
grant select, insert on table public.church_memberships to authenticated;

create policy "church_memberships_select_own"
on public.church_memberships
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "church_memberships_insert_own"
on public.church_memberships
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and status in ('pending', 'sympathizer')
  and is_primary is false
  and church_role = 'member'
);

create or replace function public.is_church_manager(target_church_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.church_memberships as manager
    where manager.user_id = (select auth.uid())
      and manager.church_id = target_church_id
      and manager.church_role in ('church_leader', 'church_admin')
  );
$$;

revoke all on function public.is_church_manager(uuid)
from public, anon, authenticated;

drop function if exists public.get_church_membership_requests();

create function public.get_church_membership_requests()
returns table (
  membership_id uuid,
  church_id uuid,
  church_name text,
  member_id uuid,
  first_name text,
  last_name text,
  city text,
  status text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    memberships.id,
    memberships.church_id,
    churches.name::text,
    memberships.user_id,
    profiles.first_name::text,
    profiles.last_name::text,
    profiles.city::text,
    memberships.status::text
  from public.church_memberships as memberships
  join public.churches as churches
    on churches.id = memberships.church_id
  left join public.profiles as profiles
    on profiles.id = memberships.user_id
  where public.is_church_manager(memberships.church_id)
  order by churches.name, profiles.last_name, profiles.first_name;
$$;

revoke all on function public.get_church_membership_requests() from public, anon;
grant execute on function public.get_church_membership_requests() to authenticated;

create or replace function public.confirm_church_membership(membership_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_church_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication is required to confirm membership.';
  end if;

  select memberships.church_id
  into target_church_id
  from public.church_memberships as memberships
  where memberships.id = membership_id
    and memberships.status = 'pending';

  if target_church_id is null then
    raise exception 'Pending church membership was not found.';
  end if;

  if not public.is_church_manager(target_church_id) then
    raise exception 'You are not authorized to confirm membership for this church.';
  end if;

  update public.church_memberships as memberships
  set status = 'confirmed'
  where memberships.id = membership_id
    and memberships.status = 'pending';

  if not found then
    raise exception 'Pending church membership was not found.';
  end if;
end;
$$;

revoke all on function public.confirm_church_membership(uuid) from public, anon;
grant execute on function public.confirm_church_membership(uuid) to authenticated;

create or replace function public.set_primary_church_membership(membership_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_church_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication is required to set a primary church.';
  end if;

  select memberships.church_id
  into target_church_id
  from public.church_memberships as memberships
  where memberships.id = membership_id
    and memberships.user_id = (select auth.uid());

  if target_church_id is null then
    raise exception 'Your church membership was not found.';
  end if;

  update public.church_memberships as memberships
  set is_primary = false
  where memberships.user_id = (select auth.uid())
    and memberships.is_primary is true;

  update public.church_memberships as memberships
  set is_primary = true
  where memberships.id = membership_id
    and memberships.user_id = (select auth.uid());

  update public.profiles as profiles
  set home_church_id = target_church_id
  where profiles.id = (select auth.uid());
end;
$$;

revoke all on function public.set_primary_church_membership(uuid) from public, anon;
grant execute on function public.set_primary_church_membership(uuid) to authenticated;
