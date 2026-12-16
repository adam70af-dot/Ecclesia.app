create or replace function public.approve_church_leader(
  target_church_id uuid,
  target_membership_id uuid,
  target_leader_role text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  seat_limit integer;
  seats_used integer;
begin
  if not public.is_church_admin(target_church_id) then
    raise exception 'Only a church pastor or admin can approve leaders.';
  end if;

  if target_leader_role is null
    or target_leader_role not in ('media', 'events', 'community')
  then
    raise exception 'Invalid church leader role.';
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

  update public.church_memberships as memberships
  set
    status = 'confirmed',
    church_role = 'church_leader',
    leader_role = target_leader_role,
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

create or replace function public.reject_church_membership(
  target_church_id uuid,
  target_membership_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  rejected_user_id uuid;
  was_primary boolean;
begin
  if not public.is_church_admin(target_church_id) then
    raise exception 'Only a church pastor or admin can reject memberships.';
  end if;

  delete from public.church_memberships as memberships
  where memberships.id = target_membership_id
    and memberships.church_id = target_church_id
    and memberships.status = 'pending'
    and memberships.church_role = 'member'
  returning memberships.user_id, memberships.is_primary
  into rejected_user_id, was_primary;

  if not found then
    raise exception 'Pending church membership was not found.';
  end if;

  if was_primary then
    update public.profiles as profiles
    set home_church_id = null
    where profiles.id = rejected_user_id
      and profiles.home_church_id = target_church_id;
  end if;
end;
$$;

revoke all on function public.approve_church_leader(uuid, uuid, text)
from public, anon, authenticated;
revoke all on function public.reject_church_membership(uuid, uuid)
from public, anon, authenticated;
grant execute on function public.approve_church_leader(uuid, uuid, text)
to authenticated;
grant execute on function public.reject_church_membership(uuid, uuid)
to authenticated;
