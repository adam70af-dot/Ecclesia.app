alter table public.events
  add column if not exists end_date timestamptz,
  add column if not exists visibility text not null default 'global',
  add column if not exists created_by uuid
    references auth.users (id) on delete set null;

alter table public.events
  alter column created_by set default auth.uid();

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'events_visibility_check'
      and conrelid = 'public.events'::regclass
  ) then
    alter table public.events
      add constraint events_visibility_check
      check (visibility in ('global', 'internal'));
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'events_end_after_start_check'
      and conrelid = 'public.events'::regclass
  ) then
    alter table public.events
      add constraint events_end_after_start_check
      check (end_date is null or end_date >= event_date);
  end if;
end
$$;

create or replace function public.can_manage_church_events(
  target_church_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce(
      (select auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin',
      false
    )
    or exists (
      select 1
      from public.church_memberships as memberships
      where memberships.user_id = (select auth.uid())
        and memberships.church_id = target_church_id
        and memberships.status = 'confirmed'
        and memberships.church_role in ('church_admin', 'church_leader')
    );
$$;

revoke all on function public.can_manage_church_events(uuid)
from public, anon, authenticated;
grant execute on function public.can_manage_church_events(uuid)
to authenticated;

alter table public.events enable row level security;

do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'events'
  loop
    execute format(
      'drop policy %I on public.events',
      existing_policy.policyname
    );
  end loop;
end
$$;

grant select on table public.events to anon, authenticated;
grant insert on table public.events to authenticated;

do $$
declare
  event_id_sequence regclass;
begin
  event_id_sequence := pg_get_serial_sequence('public.events', 'id');

  if event_id_sequence is not null then
    execute format(
      'grant usage, select on sequence %s to authenticated',
      event_id_sequence
    );
  end if;
end
$$;

create policy "events_select_global"
on public.events
for select
to anon, authenticated
using (visibility = 'global');

create policy "events_select_internal_members"
on public.events
for select
to authenticated
using (
  visibility = 'internal'
  and (
    coalesce(
      (select auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin',
      false
    )
    or exists (
      select 1
      from public.church_memberships as memberships
      where memberships.user_id = (select auth.uid())
        and memberships.church_id = events.church_id
        and memberships.status = 'confirmed'
    )
  )
);

create policy "events_insert_church_managers"
on public.events
for insert
to authenticated
with check (
  created_by = (select auth.uid())
  and public.can_manage_church_events(church_id)
);
