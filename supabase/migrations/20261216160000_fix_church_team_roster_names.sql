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

revoke all on function public.get_church_team_roster(uuid) from public, anon;
grant execute on function public.get_church_team_roster(uuid) to authenticated;
