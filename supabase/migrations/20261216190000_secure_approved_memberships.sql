begin;

-- This migration targets the schema inspected on 2026-12-16. Run it on a
-- staging copy first; it changes access rules and existing membership states.
do $$
declare
  unexpected text;
begin
  select string_agg(format('%I.%I', tablename, policyname), ', ')
  into unexpected
  from pg_catalog.pg_policies
  where schemaname = 'public'
    and tablename in ('church_memberships', 'profiles', 'events', 'prayers', 'prayer_supports', 'social_media_posts')
    and (tablename, policyname) not in (
      ('church_memberships', 'Widoczność członkostw'),
      ('church_memberships', 'Zarządzanie członkostwem'),
      ('church_memberships', 'Zgłaszanie członkostwa'),
      ('church_memberships', 'church_memberships_safe_self_insert'),
      ('profiles', 'Edycja własnego profilu'),
      ('profiles', 'Odczyt profilu dla zalogowanych'),
      ('profiles', 'Użytkownicy mogą dodawać swój profil'),
      ('profiles', 'Użytkownicy mogą edytować własny profil'),
      ('profiles', 'Użytkownicy mogą odczytywać własny profil'),
      ('events', 'Publiczny odczyt wydarzeń'),
      ('events', 'Zalogowani mogą dodawać wydarzenia'),
      ('prayers', 'Każdy może aktualizować licznik modlitw'),
      ('prayers', 'Publiczny odczyt intencji'),
      ('prayers', 'Zalogowani mogą dodawać intencje'),
      ('prayer_supports', 'Każdy może odczytywać wsparcie modlitewne'),
      ('prayer_supports', 'Zalogowani mogą dodawać swoje wsparcie'),
      ('social_media_posts', 'Dostęp do postów social media')
    );
  if unexpected is not null then
    raise exception 'Unexpected RLS policies; review before migration: %', unexpected;
  end if;
end;
$$;

do $$
declare
  item record;
  columns_sql text;
begin
  for item in
    select c.oid, c.relname
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname in ('church_memberships', 'profiles', 'events', 'prayers', 'prayer_supports', 'social_media_posts')
      and c.relkind in ('r', 'p')
  loop
    select string_agg(format('%I', a.attname), ', ' order by a.attnum)
    into columns_sql
    from pg_catalog.pg_attribute a
    where a.attrelid = item.oid and a.attnum > 0 and not a.attisdropped;
    execute format('revoke all privileges (%s) on table public.%I from public, anon, authenticated',
      columns_sql, item.relname);
  end loop;
end;
$$;

alter table public.church_memberships
  drop constraint if exists church_memberships_church_role_check;

update public.church_memberships
set church_role = case
      when status in ('visitor', 'sympathizer') then 'sympathizer'
      when church_role = 'church_leader' and leader_role = 'media' then 'media_leader'
      when church_role = 'church_leader' then 'leader'
      else coalesce(church_role, 'member')
    end,
    status = case
      when status in ('confirmed', 'visitor', 'sympathizer') then 'approved'
      else coalesce(status, 'pending')
    end;

do $$
begin
  if exists (
    select 1 from public.church_memberships
    where status = 'approved'
      and church_role in ('admin', 'church_admin', 'leader', 'media_leader')
    group by church_id having count(*) > 4
  ) then
    raise exception 'A church already exceeds the four-leader limit; resolve before migration';
  end if;
end;
$$;

alter table public.church_memberships
  alter column status set default 'pending',
  alter column status set not null,
  alter column church_role set default 'member',
  alter column church_role set not null,
  alter column is_primary set default false;

alter table public.church_memberships
  add constraint approved_membership_status_check
    check (status in ('pending', 'approved', 'rejected')),
  add constraint approved_membership_role_check
    check (church_role in ('member', 'sympathizer', 'media_leader', 'leader', 'church_admin', 'admin'));

alter table public.prayers
  add column if not exists is_approved boolean default false;
update public.prayers set is_approved = true where church_id is null;
update public.prayers set is_approved = false where is_approved is null;
alter table public.prayers
  alter column is_approved set default false,
  alter column is_approved set not null;

create or replace function public.is_approved_church_member(target_church_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.church_memberships m
    where m.user_id = (select auth.uid())
      and m.church_id = target_church_id
      and m.status = 'approved'
  );
$$;

create or replace function public.is_church_manager(target_church_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.church_memberships m
    where m.user_id = (select auth.uid())
      and m.church_id = target_church_id
      and m.status = 'approved'
      and m.church_role in ('admin', 'church_admin', 'leader', 'media_leader')
  );
$$;

create or replace function public.is_church_admin(target_church_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.church_memberships m
    where m.user_id = (select auth.uid())
      and m.church_id = target_church_id
      and m.status = 'approved'
      and m.church_role in ('admin', 'church_admin')
  );
$$;

create or replace function public.is_church_prayer_moderator(target_church_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.church_memberships m
    where m.user_id = (select auth.uid())
      and m.church_id = target_church_id
      and m.status = 'approved'
      and m.church_role in ('admin', 'church_admin', 'leader')
  );
$$;

create or replace function public.can_manage_church_social_media(target_church_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.church_memberships m
    where m.user_id = (select auth.uid())
      and m.church_id = target_church_id
      and m.status = 'approved'
      and m.church_role in ('admin', 'church_admin', 'media_leader')
  );
$$;

revoke all on function public.is_approved_church_member(uuid) from public, anon, authenticated;
revoke all on function public.is_church_manager(uuid) from public, anon, authenticated;
revoke all on function public.is_church_admin(uuid) from public, anon, authenticated;
revoke all on function public.is_church_prayer_moderator(uuid) from public, anon, authenticated;
revoke all on function public.can_manage_church_social_media(uuid) from public, anon, authenticated;
grant execute on function public.is_approved_church_member(uuid) to anon, authenticated;
grant execute on function public.is_church_manager(uuid) to authenticated;
grant execute on function public.is_church_admin(uuid) to authenticated;
grant execute on function public.is_church_prayer_moderator(uuid) to authenticated;
grant execute on function public.can_manage_church_social_media(uuid) to authenticated;

alter table public.church_memberships enable row level security;
drop policy if exists "Widoczność członkostw" on public.church_memberships;
drop policy if exists "Zarządzanie członkostwem" on public.church_memberships;
drop policy if exists "Zgłaszanie członkostwa" on public.church_memberships;
drop policy if exists "church_memberships_safe_self_insert" on public.church_memberships;
revoke all on public.church_memberships from public, anon, authenticated;
grant select on public.church_memberships to authenticated;
grant insert (user_id, church_id, status, is_primary, church_role, leader_role, role_in_church)
  on public.church_memberships to authenticated;
create policy membership_read_own on public.church_memberships for select to authenticated
  using (user_id = (select auth.uid()));
create policy membership_join_own on public.church_memberships for insert to authenticated
  with check (
    user_id = (select auth.uid()) and status = 'pending'
    and church_role = 'member' and leader_role is null and is_primary is false
    and role_in_church in ('member', 'sympathizer')
  );

alter table public.profiles enable row level security;
drop policy if exists "Edycja własnego profilu" on public.profiles;
drop policy if exists "Odczyt profilu dla zalogowanych" on public.profiles;
drop policy if exists "Użytkownicy mogą dodawać swój profil" on public.profiles;
drop policy if exists "Użytkownicy mogą edytować własny profil" on public.profiles;
drop policy if exists "Użytkownicy mogą odczytywać własny profil" on public.profiles;
revoke all on public.profiles from public, anon, authenticated;
grant select on public.profiles to authenticated;
grant insert (id, first_name, last_name, avatar_url, city, bio, birth_date, baptism_date,
  wedding_date, allow_birthday_wishes, show_birthday_in_church,
  show_anniversaries_in_church, preferred_language, display_name)
  on public.profiles to authenticated;
grant update (id, first_name, last_name, avatar_url, city, bio, birth_date, baptism_date,
  wedding_date, allow_birthday_wishes, show_birthday_in_church,
  show_anniversaries_in_church, preferred_language, display_name)
  on public.profiles to authenticated;
create policy profile_read_own on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy profile_insert_own on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));
create policy profile_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

alter table public.events enable row level security;
alter table public.events alter column created_by set default auth.uid();
drop policy if exists "Publiczny odczyt wydarzeń" on public.events;
drop policy if exists "Zalogowani mogą dodawać wydarzenia" on public.events;
revoke all on public.events from public, anon, authenticated;
grant select on public.events to anon, authenticated;
grant insert, update, delete on public.events to authenticated;
create policy event_read on public.events for select to anon, authenticated
  using (church_id is null or visibility = 'global' or public.is_approved_church_member(church_id));
create policy event_insert on public.events for insert to authenticated
  with check (
    created_by = (select auth.uid()) and (
      public.is_church_manager(church_id)
      or (church_id is null and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin')
    )
  );
create policy event_update on public.events for update to authenticated
  using (public.is_church_manager(church_id) or (church_id is null and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin'))
  with check (public.is_church_manager(church_id) or (church_id is null and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin'));
create policy event_delete on public.events for delete to authenticated
  using (public.is_church_manager(church_id) or (church_id is null and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin'));

alter table public.prayers enable row level security;
drop policy if exists "Każdy może aktualizować licznik modlitw" on public.prayers;
drop policy if exists "Publiczny odczyt intencji" on public.prayers;
drop policy if exists "Zalogowani mogą dodawać intencje" on public.prayers;
revoke all on public.prayers from public, anon, authenticated;
grant select (id, title, content, author_name, is_anonymous, created_at, prayer_count,
  church_id, is_public, status, expires_at, language_code, is_approved)
  on public.prayers to anon, authenticated;
grant insert (title, content, author_name, is_anonymous, prayer_count, church_id,
  is_public, status, expires_at, language_code, user_id)
  on public.prayers to anon, authenticated;
grant update (title, content, author_name, is_anonymous, status, expires_at, language_code)
  on public.prayers to authenticated;
grant delete on public.prayers to authenticated;
create policy prayer_read on public.prayers for select to anon, authenticated
  using (
    (church_id is null and is_approved is true)
    or public.is_approved_church_member(church_id)
    or (church_id is null and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin')
  );
create policy prayer_insert on public.prayers for insert to anon, authenticated
  with check (
    (user_id is null or user_id = (select auth.uid()))
    and is_approved is false and prayer_count = 0 and status = 'active'
    and (church_id is null or public.is_approved_church_member(church_id))
  );
create policy prayer_update on public.prayers for update to authenticated
  using (
    (church_id is null and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin')
    or public.is_church_prayer_moderator(church_id)
  )
  with check (
    (church_id is null and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin')
    or public.is_church_prayer_moderator(church_id)
  );
create policy prayer_delete on public.prayers for delete to authenticated
  using (
    (church_id is null and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin')
    or public.is_church_prayer_moderator(church_id)
  );

alter table public.prayer_supports enable row level security;
drop policy if exists "Każdy może odczytywać wsparcie modlitewne" on public.prayer_supports;
drop policy if exists "Zalogowani mogą dodawać swoje wsparcie" on public.prayer_supports;
revoke all on public.prayer_supports from public, anon, authenticated;
grant select, delete on public.prayer_supports to authenticated;
grant insert (prayer_id, prayer_request_id, user_id) on public.prayer_supports to authenticated;
create policy support_read_own on public.prayer_supports for select to authenticated
  using (user_id = (select auth.uid()));
create policy support_insert_own on public.prayer_supports for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (prayer_id is null or prayer_request_id is null or prayer_id = prayer_request_id)
    and exists (select 1 from public.prayers p where p.id = coalesce(prayer_id, prayer_request_id))
  );
create policy support_delete_own on public.prayer_supports for delete to authenticated
  using (user_id = (select auth.uid()));
do $$
begin
  if exists (
    select 1 from public.prayer_supports
    where prayer_id is not null and prayer_request_id is not null
      and prayer_id <> prayer_request_id
  ) then
    raise exception 'Conflicting prayer support IDs; repair before migration';
  end if;
end;
$$;
update public.prayer_supports
set prayer_id = coalesce(prayer_id, prayer_request_id),
    prayer_request_id = coalesce(prayer_request_id, prayer_id)
where prayer_id is null or prayer_request_id is null;
create or replace function public.sync_prayer_support_ids()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.prayer_id is not null and new.prayer_request_id is not null
     and new.prayer_id <> new.prayer_request_id then
    raise exception 'Niezgodne identyfikatory intencji';
  end if;
  new.prayer_id := coalesce(new.prayer_id, new.prayer_request_id);
  new.prayer_request_id := new.prayer_id;
  if new.prayer_id is null then
    raise exception 'Brak identyfikatora intencji';
  end if;
  return new;
end;
$$;
revoke all on function public.sync_prayer_support_ids() from public, anon, authenticated;
create trigger sync_prayer_support_ids
  before insert or update on public.prayer_supports
  for each row execute function public.sync_prayer_support_ids();
create unique index prayer_supports_user_prayer_security_unique
  on public.prayer_supports (user_id, (coalesce(prayer_id, prayer_request_id)));

alter table public.social_media_posts enable row level security;
drop policy if exists "Dostęp do postów social media" on public.social_media_posts;
revoke all on public.social_media_posts from public, anon, authenticated;
grant select, insert, delete on public.social_media_posts to authenticated;
create policy social_read on public.social_media_posts for select to authenticated
  using (public.can_manage_church_social_media(church_id));
create policy social_insert on public.social_media_posts for insert to authenticated
  with check (
    public.can_manage_church_social_media(church_id)
    and created_by = (select auth.uid()) and status = 'draft' and published_at is null
  );
create policy social_delete on public.social_media_posts for delete to authenticated
  using (public.can_manage_church_social_media(church_id) and status = 'draft');

revoke all on function public.increment_prayer_count(uuid) from public, anon, authenticated;
revoke all on function public.update_prayer_count() from public, anon, authenticated;

create or replace function public.get_church_pending_members(target_church_id uuid)
returns table (
  membership_id uuid, user_id uuid, full_name text, email text, role text,
  status text, created_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_church_manager(target_church_id) then
    raise exception 'Brak uprawnień do listy zgłoszeń';
  end if;
  return query
  select m.id, m.user_id,
    coalesce(nullif(p.display_name, ''), nullif(concat_ws(' ', p.first_name, p.last_name), ''), 'Nowy użytkownik'),
    u.email::text, m.role_in_church::text, m.status::text, m.created_at
  from public.church_memberships m
  left join public.profiles p on p.id = m.user_id
  left join auth.users u on u.id = m.user_id
  where m.church_id = target_church_id and m.status = 'pending'
  order by m.created_at;
end;
$$;

create or replace function public.get_church_team_roster(target_church_id uuid)
returns table (
  id uuid, user_id uuid, display_name text, email text, church_role text,
  leader_role text, status text, is_primary boolean, joined_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_church_manager(target_church_id) then
    raise exception 'Brak uprawnień do listy zespołu';
  end if;
  return query
  select m.id, m.user_id,
    coalesce(nullif(p.display_name, ''), nullif(concat_ws(' ', p.first_name, p.last_name), ''), 'Użytkownik'),
    u.email::text, m.church_role::text, m.leader_role::text, m.status::text,
    m.is_primary, m.created_at
  from public.church_memberships m
  left join public.profiles p on p.id = m.user_id
  left join auth.users u on u.id = m.user_id
  where m.church_id = target_church_id and m.status = 'approved'
    and m.church_role in ('admin', 'church_admin', 'leader', 'media_leader')
  order by m.created_at;
end;
$$;

create or replace function public.get_church_approved_members(target_church_id uuid)
returns table (
  id uuid, user_id uuid, display_name text, email text, church_role text, status text
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_church_manager(target_church_id) then
    raise exception 'Brak uprawnień do listy członków';
  end if;
  return query
  select m.id, m.user_id,
    coalesce(nullif(p.display_name, ''), nullif(concat_ws(' ', p.first_name, p.last_name), ''), 'Użytkownik'),
    u.email::text, m.church_role::text, m.status::text
  from public.church_memberships m
  left join public.profiles p on p.id = m.user_id
  left join auth.users u on u.id = m.user_id
  where m.church_id = target_church_id and m.status = 'approved'
  order by m.created_at;
end;
$$;

create or replace function public.get_church_leader_seat_usage(target_church_id uuid)
returns table (used_seats bigint, max_seats bigint)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_church_manager(target_church_id) then
    raise exception 'Brak uprawnień do sprawdzenia stanowisk liderów';
  end if;
  return query
  select count(*)::bigint, 4::bigint from public.church_memberships m
  where m.church_id = target_church_id and m.status = 'approved'
    and m.church_role in ('admin', 'church_admin', 'leader', 'media_leader');
end;
$$;

drop function public.get_upcoming_church_anniversaries(uuid);
create function public.get_upcoming_church_anniversaries(target_church_id uuid)
returns table (
  member_id uuid, first_name text, last_name text, email text, occasion text,
  occasion_date date, allow_wishes boolean
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  local_today date := (now() at time zone 'Europe/Warsaw')::date;
begin
  if not public.is_church_manager(target_church_id) then
    raise exception 'Brak uprawnień do rocznic';
  end if;
  return query
  select m.user_id, p.first_name::text, p.last_name::text,
    case when p.allow_birthday_wishes then u.email::text else null end,
    occasions.occasion, (local_today + upcoming.day_offset)::date,
    coalesce(p.allow_birthday_wishes, false)
  from public.church_memberships m
  join public.profiles p on p.id = m.user_id
  join auth.users u on u.id = m.user_id
  cross join generate_series(0, 6) as upcoming(day_offset)
  cross join lateral (
    values
      ('birthday'::text, p.birth_date, p.show_birthday_in_church),
      ('baptism'::text, p.baptism_date, p.show_anniversaries_in_church),
      ('wedding'::text, p.wedding_date, p.show_anniversaries_in_church)
  ) as occasions(occasion, original_date, is_visible)
  where m.church_id = target_church_id and m.status = 'approved'
    and occasions.is_visible is true and occasions.original_date is not null
    and extract(month from occasions.original_date) = extract(month from local_today + upcoming.day_offset)
    and extract(day from occasions.original_date) = extract(day from local_today + upcoming.day_offset)
  order by local_today + upcoming.day_offset, p.last_name, p.first_name, occasions.occasion;
end;
$$;

revoke all on function public.get_church_pending_members(uuid) from public, anon, authenticated;
revoke all on function public.get_church_team_roster(uuid) from public, anon, authenticated;
revoke all on function public.get_church_approved_members(uuid) from public, anon, authenticated;
revoke all on function public.get_church_leader_seat_usage(uuid) from public, anon, authenticated;
revoke all on function public.get_upcoming_church_anniversaries(uuid) from public, anon, authenticated;
grant execute on function public.get_church_pending_members(uuid) to authenticated;
grant execute on function public.get_church_team_roster(uuid) to authenticated;
grant execute on function public.get_church_approved_members(uuid) to authenticated;
grant execute on function public.get_church_leader_seat_usage(uuid) to authenticated;
grant execute on function public.get_upcoming_church_anniversaries(uuid) to authenticated;

create or replace function public.approve_church_membership(
  target_membership_id uuid,
  target_church_id uuid default null,
  approved_status text default 'approved'
)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  target public.church_memberships%rowtype;
  target_role text;
begin
  if (select auth.uid()) is null then
    raise exception 'Niezalogowany użytkownik';
  end if;
  if approved_status is null or approved_status not in ('approved', 'confirmed', 'visitor') then
    raise exception 'Nieprawidłowy status zatwierdzenia';
  end if;
  select * into target from public.church_memberships
  where id = target_membership_id for update;
  if not found or (target_church_id is not null and target.church_id <> target_church_id) then
    raise exception 'Nie znaleziono członkostwa w tym kościele';
  end if;
  if not public.is_church_manager(target.church_id) then
    raise exception 'Brak uprawnień do zatwierdzania członków';
  end if;
  if target.status <> 'pending' or target.church_role <> 'member' then
    raise exception 'Zgłoszenie nie oczekuje na zatwierdzenie';
  end if;
  target_role := case when approved_status = 'visitor' then 'sympathizer' else 'member' end;
  update public.church_memberships
  set status = 'approved', church_role = target_role, leader_role = null,
      confirmed_by = (select auth.uid()), confirmed_at = now()
  where id = target_membership_id;
  return jsonb_build_object('success', true);
end;
$$;

create or replace function public.approve_church_leader(
  target_church_id uuid, target_membership_id uuid, target_leader_role text
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  used_seats bigint;
  new_role text;
begin
  if not public.is_church_admin(target_church_id) then
    raise exception 'Brak uprawnień do zatwierdzania liderów';
  end if;
  if target_leader_role is null or target_leader_role not in ('media', 'events', 'community', 'media_leader', 'leader') then
    raise exception 'Nieprawidłowa rola lidera';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_church_id::text, 0));
  select count(*) into used_seats from public.church_memberships m
  where m.church_id = target_church_id and m.status = 'approved'
    and m.church_role in ('admin', 'church_admin', 'leader', 'media_leader');
  if used_seats >= 4 then
    raise exception 'Osiągnięto maksymalny limit 4 stanowisk liderów dla tego kościoła';
  end if;
  new_role := case when target_leader_role in ('media', 'media_leader') then 'media_leader' else 'leader' end;
  update public.church_memberships
  set status = 'approved', church_role = new_role,
      leader_role = case when target_leader_role in ('media', 'events', 'community') then target_leader_role else null end,
      confirmed_by = (select auth.uid()), confirmed_at = now()
  where id = target_membership_id and church_id = target_church_id
    and status = 'pending' and church_role = 'member';
  if not found then
    raise exception 'Nie znaleziono oczekującego zgłoszenia';
  end if;
end;
$$;

create or replace function public.reject_church_membership(target_church_id uuid, target_membership_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_church_admin(target_church_id) then
    raise exception 'Brak uprawnień do odrzucania zgłoszeń';
  end if;
  update public.church_memberships
  set status = 'rejected', is_primary = false
  where id = target_membership_id and church_id = target_church_id and status = 'pending';
  if not found then
    raise exception 'Nie znaleziono oczekującego zgłoszenia';
  end if;
end;
$$;

create or replace function public.confirm_church_membership(membership_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.approve_church_membership(membership_id, null, 'approved');
end;
$$;

create or replace function public.update_church_leader_role(
  target_church_id uuid, target_membership_id uuid, target_leader_role text
)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_church_admin(target_church_id) then
    raise exception 'Brak uprawnień do zmiany roli lidera';
  end if;
  if target_leader_role is null or target_leader_role not in ('media', 'events', 'community', 'media_leader', 'leader') then
    raise exception 'Nieprawidłowa rola lidera';
  end if;
  update public.church_memberships
  set church_role = case when target_leader_role in ('media', 'media_leader') then 'media_leader' else 'leader' end,
      leader_role = case when target_leader_role in ('media', 'events', 'community') then target_leader_role else null end
  where id = target_membership_id and church_id = target_church_id
    and status = 'approved' and church_role in ('leader', 'media_leader');
  if not found then
    raise exception 'Nie znaleziono zatwierdzonego lidera';
  end if;
end;
$$;

create or replace function public.demote_church_leader(target_church_id uuid, target_membership_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_church_admin(target_church_id) then
    raise exception 'Brak uprawnień do zmiany roli lidera';
  end if;
  update public.church_memberships set church_role = 'member', leader_role = null
  where id = target_membership_id and church_id = target_church_id
    and status = 'approved' and church_role in ('leader', 'media_leader');
  if not found then
    raise exception 'Nie znaleziono zatwierdzonego lidera';
  end if;
end;
$$;

revoke all on function public.approve_church_membership(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.approve_church_leader(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.reject_church_membership(uuid, uuid) from public, anon, authenticated;
revoke all on function public.confirm_church_membership(uuid) from public, anon, authenticated;
revoke all on function public.update_church_leader_role(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.demote_church_leader(uuid, uuid) from public, anon, authenticated;
grant execute on function public.approve_church_membership(uuid, uuid, text) to authenticated;
grant execute on function public.approve_church_leader(uuid, uuid, text) to authenticated;
grant execute on function public.reject_church_membership(uuid, uuid) to authenticated;
grant execute on function public.confirm_church_membership(uuid) to authenticated;
grant execute on function public.update_church_leader_role(uuid, uuid, text) to authenticated;
grant execute on function public.demote_church_leader(uuid, uuid) to authenticated;

create or replace function public.get_church_membership_requests()
returns table (
  membership_id uuid, church_id uuid, church_name text, member_id uuid,
  first_name text, last_name text, city text, status text
)
language sql stable security definer set search_path = ''
as $$
  select m.id, m.church_id, c.name::text, m.user_id,
         p.first_name::text, p.last_name::text, p.city::text, m.status::text
  from public.church_memberships m
  join public.churches c on c.id = m.church_id
  left join public.profiles p on p.id = m.user_id
  where m.status = 'pending' and public.is_church_manager(m.church_id);
$$;
revoke all on function public.get_church_membership_requests() from public, anon, authenticated;
grant execute on function public.get_church_membership_requests() to authenticated;

create or replace function public.get_my_prayer_ids()
returns table (prayer_id uuid)
language sql stable security definer set search_path = ''
as $$
  select p.id from public.prayers p where p.user_id = (select auth.uid());
$$;

create or replace function public.get_my_prayers()
returns table (
  id uuid, title text, content text, author_name text, is_anonymous boolean,
  created_at timestamptz, prayer_count integer, church_id uuid, is_public boolean,
  status text, expires_at timestamptz, language_code text, is_approved boolean
)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.title::text, p.content::text, p.author_name::text, p.is_anonymous,
    p.created_at, p.prayer_count, p.church_id, p.is_public, p.status::text,
    p.expires_at, p.language_code::text, p.is_approved
  from public.prayers p
  where p.user_id = (select auth.uid())
    and (p.church_id is null or public.is_approved_church_member(p.church_id))
  order by p.created_at desc;
$$;
revoke all on function public.get_my_prayer_ids() from public, anon, authenticated;
revoke all on function public.get_my_prayers() from public, anon, authenticated;
grant execute on function public.get_my_prayer_ids() to authenticated;
grant execute on function public.get_my_prayers() to authenticated;

create or replace function public.publish_church_social_media_post(target_post_id uuid)
returns timestamptz
language plpgsql security definer set search_path = ''
as $$
declare
  target_church uuid;
  published_time timestamptz;
begin
  select p.church_id into target_church
  from public.social_media_posts p where p.id = target_post_id;
  if target_church is null or not public.can_manage_church_social_media(target_church) then
    raise exception 'Brak uprawnień do publikacji posta';
  end if;
  update public.social_media_posts p set status = 'published', published_at = now()
  where p.id = target_post_id and p.church_id = target_church and p.status = 'draft'
  returning p.published_at into published_time;
  if published_time is null then
    raise exception 'Nie znaleziono szkicu do opublikowania';
  end if;
  return published_time;
end;
$$;
revoke all on function public.publish_church_social_media_post(uuid) from public, anon, authenticated;
grant execute on function public.publish_church_social_media_post(uuid) to authenticated;

create or replace function public.moderate_public_prayer(target_prayer_id uuid, approve boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if coalesce((select auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin', false) is not true then
    raise exception 'Brak uprawnień do moderowania intencji publicznych';
  end if;
  if approve is null then
    raise exception 'Nieprawidłowa decyzja moderacyjna';
  end if;
  update public.prayers set is_approved = approve
  where id = target_prayer_id and church_id is null;
  if not found then
    raise exception 'Nie znaleziono intencji publicznej';
  end if;
end;
$$;
revoke all on function public.moderate_public_prayer(uuid, boolean) from public, anon, authenticated;
grant execute on function public.moderate_public_prayer(uuid, boolean) to authenticated;

notify pgrst, 'reload schema';
commit;
