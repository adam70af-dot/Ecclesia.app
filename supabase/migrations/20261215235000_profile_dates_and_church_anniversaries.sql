alter table public.profiles
  add column if not exists birth_date date,
  add column if not exists baptism_date date,
  add column if not exists wedding_date date,
  add column if not exists allow_birthday_wishes boolean not null default false,
  add column if not exists show_birthday_in_church boolean not null default false,
  add column if not exists show_anniversaries_in_church boolean not null default false;

create or replace function public.get_upcoming_church_anniversaries(
  target_church_id uuid
)
returns table (
  member_id uuid,
  first_name text,
  last_name text,
  email text,
  occasion text,
  occasion_date date,
  allow_wishes boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  local_today date := (now() at time zone 'Europe/Warsaw')::date;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication is required to view church anniversaries.';
  end if;

  if not public.is_church_manager(target_church_id) then
    raise exception 'You are not authorized to view this church anniversary list.';
  end if;

  return query
  select
    memberships.user_id,
    profiles.first_name::text,
    profiles.last_name::text,
    case
      when profiles.allow_birthday_wishes then users.email::text
      else null
    end,
    occasions.occasion,
    (local_today + upcoming.day_offset)::date,
    profiles.allow_birthday_wishes
  from public.church_memberships as memberships
  join public.profiles as profiles
    on profiles.id = memberships.user_id
  join auth.users as users
    on users.id = memberships.user_id
  cross join generate_series(0, 6) as upcoming(day_offset)
  cross join lateral (
    values
      (
        'birthday'::text,
        profiles.birth_date,
        profiles.show_birthday_in_church
      ),
      (
        'baptism'::text,
        profiles.baptism_date,
        profiles.show_anniversaries_in_church
      ),
      (
        'wedding'::text,
        profiles.wedding_date,
        profiles.show_anniversaries_in_church
      )
  ) as occasions(occasion, original_date, is_visible)
  where memberships.church_id = target_church_id
    and memberships.status = 'confirmed'
    and occasions.is_visible is true
    and occasions.original_date is not null
    and extract(month from occasions.original_date)
      = extract(month from local_today + upcoming.day_offset)
    and extract(day from occasions.original_date)
      = extract(day from local_today + upcoming.day_offset)
  order by
    local_today + upcoming.day_offset,
    profiles.last_name,
    profiles.first_name,
    occasions.occasion;
end;
$$;

revoke all on function public.get_upcoming_church_anniversaries(uuid)
from public, anon;
grant execute on function public.get_upcoming_church_anniversaries(uuid)
to authenticated;
