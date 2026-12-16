alter table public.church_memberships
  add column if not exists church_role text not null default 'member',
  add column if not exists leader_role text,
  add column if not exists confirmed_by uuid references auth.users (id);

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

  if not exists (
    select 1
    from pg_constraint
    where conname = 'church_memberships_leader_role_check'
      and conrelid = 'public.church_memberships'::regclass
  ) then
    alter table public.church_memberships
      add constraint church_memberships_leader_role_check
      check (
        leader_role is null
        or leader_role in ('media', 'events', 'community')
      );
  end if;
end
$$;

create unique index if not exists church_memberships_user_church_unique
  on public.church_memberships (user_id, church_id);
create unique index if not exists church_memberships_one_primary_per_user
  on public.church_memberships (user_id)
  where is_primary is true;

create table if not exists public.church_leader_invitations (
  id uuid primary key default gen_random_uuid(),
  church_id uuid not null references public.churches (id) on delete cascade,
  email text not null,
  leader_role text not null
    check (leader_role in ('media', 'events', 'community')),
  invited_by uuid not null references auth.users (id),
  auth_user_id uuid references auth.users (id) on delete set null,
  status text not null default 'reserved'
    check (status in ('reserved', 'sent', 'accepted', 'failed', 'cancelled')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);

create unique index if not exists church_leader_invitations_active_email_unique
  on public.church_leader_invitations (church_id, lower(email))
  where status in ('reserved', 'sent');
create index if not exists church_leader_invitations_seat_count_idx
  on public.church_leader_invitations (church_id, status);

alter table public.church_leader_invitations enable row level security;
revoke all on table public.church_leader_invitations
from public, anon, authenticated;
grant all on table public.church_leader_invitations to service_role;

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
      and manager.status = 'confirmed'
      and manager.church_role in ('church_leader', 'church_admin')
  );
$$;

create or replace function public.is_church_admin(target_church_id uuid)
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
      and manager.status = 'confirmed'
      and manager.church_role = 'church_admin'
  );
$$;

revoke all on function public.is_church_manager(uuid)
from public, anon, authenticated;
revoke all on function public.is_church_admin(uuid)
from public, anon, authenticated;

create or replace function public.get_church_team_roster(target_church_id uuid)
returns table (
  membership_id uuid,
  user_id uuid,
  first_name text,
  last_name text,
  email text,
  church_role text,
  leader_role text,
  status text
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_church_manager(target_church_id) then
    raise exception 'You are not authorized to view this church team.';
  end if;

  return query
  select
    memberships.id,
    memberships.user_id,
    profiles.first_name::text,
    profiles.last_name::text,
    users.email::text,
    memberships.church_role::text,
    memberships.leader_role::text,
    memberships.status::text
  from public.church_memberships as memberships
  join auth.users as users
    on users.id = memberships.user_id
  left join public.profiles as profiles
    on profiles.id = memberships.user_id
  where memberships.church_id = target_church_id
    and memberships.status = 'confirmed'
    and memberships.church_role in ('church_admin', 'church_leader')
  order by
    case when memberships.church_role = 'church_admin' then 0 else 1 end,
    profiles.last_name,
    profiles.first_name;
end;
$$;

create or replace function public.get_church_pending_members(target_church_id uuid)
returns table (
  membership_id uuid,
  user_id uuid,
  first_name text,
  last_name text,
  email text,
  city text,
  status text
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_church_manager(target_church_id) then
    raise exception 'You are not authorized to view this church membership list.';
  end if;

  return query
  select
    memberships.id,
    memberships.user_id,
    profiles.first_name::text,
    profiles.last_name::text,
    users.email::text,
    profiles.city::text,
    memberships.status::text
  from public.church_memberships as memberships
  join auth.users as users
    on users.id = memberships.user_id
  left join public.profiles as profiles
    on profiles.id = memberships.user_id
  where memberships.church_id = target_church_id
    and memberships.status = 'pending'
    and memberships.church_role = 'member'
  order by profiles.last_name, profiles.first_name;
end;
$$;

create or replace function public.get_church_leader_seat_usage(target_church_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  seats_used integer;
begin
  if not public.is_church_manager(target_church_id) then
    raise exception 'You are not authorized to view this church plan.';
  end if;

  select
    (
      select count(*)::integer
      from public.church_memberships as memberships
      where memberships.church_id = target_church_id
        and memberships.church_role = 'church_leader'
        and memberships.status = 'confirmed'
    )
    +
    (
      select count(*)::integer
      from public.church_leader_invitations as invitations
      where invitations.church_id = target_church_id
        and invitations.status in ('reserved', 'sent')
    )
  into seats_used;

  return seats_used;
end;
$$;

create or replace function public.reserve_church_leader_invitation(
  target_church_id uuid,
  target_email text,
  target_leader_role text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  seat_limit integer;
  seats_used integer;
  invitation_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication is required to invite a church leader.';
  end if;

  if not public.is_church_admin(target_church_id) then
    raise exception 'Only a church pastor or admin can invite leaders.';
  end if;

  if target_leader_role is null
    or target_leader_role not in ('media', 'events', 'community')
  then
    raise exception 'Invalid church leader role.';
  end if;

  if target_email is null
    or lower(trim(target_email)) !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
  then
    raise exception 'A valid email address is required.';
  end if;

  perform pg_advisory_xact_lock(hashtext(target_church_id::text));

  select churches.max_leader_seats
  into seat_limit
  from public.churches as churches
  where churches.id = target_church_id;

  if seat_limit is null then
    raise exception 'The leader seat limit is not configured for this church.';
  end if;

  select public.get_church_leader_seat_usage(target_church_id)
  into seats_used;

  if seats_used >= seat_limit then
    raise exception 'The maximum number of church leader seats has been reached.';
  end if;

  insert into public.church_leader_invitations (
    church_id,
    email,
    leader_role,
    invited_by
  )
  values (
    target_church_id,
    lower(trim(target_email)),
    target_leader_role,
    (select auth.uid())
  )
  returning id into invitation_id;

  return invitation_id;
end;
$$;

create or replace function public.approve_church_membership(
  target_church_id uuid,
  target_membership_id uuid,
  approved_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_church_manager(target_church_id) then
    raise exception 'You are not authorized to approve memberships for this church.';
  end if;

  if approved_status is null
    or approved_status not in ('confirmed', 'visitor')
  then
    raise exception 'Membership status must be confirmed or visitor.';
  end if;

  update public.church_memberships as memberships
  set
    status = approved_status,
    confirmed_by = (select auth.uid())
  where memberships.id = target_membership_id
    and memberships.church_id = target_church_id
    and memberships.status = 'pending'
    and memberships.church_role = 'member';

  if not found then
    raise exception 'Pending church membership was not found.';
  end if;
end;
$$;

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
  where memberships.id = confirm_church_membership.membership_id
    and memberships.status = 'pending';

  if target_church_id is null then
    raise exception 'Pending church membership was not found.';
  end if;

  if not public.is_church_manager(target_church_id) then
    raise exception 'You are not authorized to confirm membership for this church.';
  end if;

  update public.church_memberships as memberships
  set
    status = 'confirmed',
    confirmed_by = (select auth.uid())
  where memberships.id = confirm_church_membership.membership_id
    and memberships.status = 'pending';

  if not found then
    raise exception 'Pending church membership was not found.';
  end if;
end;
$$;

create or replace function public.update_church_leader_role(
  target_church_id uuid,
  target_membership_id uuid,
  target_leader_role text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_church_admin(target_church_id) then
    raise exception 'Only a church pastor or admin can edit leader roles.';
  end if;

  if target_leader_role is null
    or target_leader_role not in ('media', 'events', 'community')
  then
    raise exception 'Invalid church leader role.';
  end if;

  update public.church_memberships as memberships
  set leader_role = target_leader_role
  where memberships.id = target_membership_id
    and memberships.church_id = target_church_id
    and memberships.church_role = 'church_leader'
    and memberships.status = 'confirmed';

  if not found then
    raise exception 'Confirmed church leader was not found.';
  end if;
end;
$$;

create or replace function public.demote_church_leader(
  target_church_id uuid,
  target_membership_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_church_admin(target_church_id) then
    raise exception 'Only a church pastor or admin can change leader membership.';
  end if;

  update public.church_memberships as memberships
  set
    church_role = 'member',
    leader_role = null
  where memberships.id = target_membership_id
    and memberships.church_id = target_church_id
    and memberships.church_role = 'church_leader'
    and memberships.status = 'confirmed';

  if not found then
    raise exception 'Confirmed church leader was not found.';
  end if;
end;
$$;

create or replace function public.accept_church_leader_invitation()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation record;
  accepted_count integer := 0;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication is required to accept a church leader invitation.';
  end if;

  for invitation in
    select *
    from public.church_leader_invitations as invitations
    where invitations.auth_user_id = (select auth.uid())
      and invitations.status = 'sent'
    for update
  loop
    insert into public.church_memberships (
      user_id,
      church_id,
      status,
      is_primary,
      church_role,
      leader_role,
      confirmed_by
    )
    values (
      (select auth.uid()),
      invitation.church_id,
      'confirmed',
      false,
      'church_leader',
      invitation.leader_role,
      invitation.invited_by
    )
    on conflict (user_id, church_id) do update
    set
      status = 'confirmed',
      church_role = 'church_leader',
      leader_role = excluded.leader_role,
      confirmed_by = invitation.invited_by;

    update public.church_leader_invitations
    set
      status = 'accepted',
      accepted_at = now()
    where id = invitation.id;

    accepted_count := accepted_count + 1;
  end loop;

  return accepted_count;
end;
$$;

revoke all on function public.get_church_team_roster(uuid) from public, anon;
revoke all on function public.get_church_pending_members(uuid) from public, anon;
revoke all on function public.get_church_leader_seat_usage(uuid) from public, anon;
revoke all on function public.reserve_church_leader_invitation(uuid, text, text)
from public, anon;
revoke all on function public.approve_church_membership(uuid, uuid, text)
from public, anon;
revoke all on function public.confirm_church_membership(uuid)
from public, anon;
revoke all on function public.update_church_leader_role(uuid, uuid, text)
from public, anon;
revoke all on function public.demote_church_leader(uuid, uuid)
from public, anon;
revoke all on function public.accept_church_leader_invitation()
from public, anon;

grant execute on function public.get_church_team_roster(uuid) to authenticated;
grant execute on function public.get_church_pending_members(uuid) to authenticated;
grant execute on function public.get_church_leader_seat_usage(uuid) to authenticated;
grant execute on function public.reserve_church_leader_invitation(uuid, text, text)
to authenticated;
grant execute on function public.approve_church_membership(uuid, uuid, text)
to authenticated;
grant execute on function public.confirm_church_membership(uuid)
to authenticated;
grant execute on function public.update_church_leader_role(uuid, uuid, text)
to authenticated;
grant execute on function public.demote_church_leader(uuid, uuid)
to authenticated;
grant execute on function public.accept_church_leader_invitation()
to authenticated;
