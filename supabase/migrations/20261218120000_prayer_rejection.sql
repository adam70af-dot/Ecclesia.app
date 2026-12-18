create table public.prayer_rejections (
  prayer_id uuid primary key references public.prayers(id) on delete cascade,
  reason text not null check (reason in ('profanity', 'offensive', 'personal_data', 'safety', 'other')),
  note text check (note is null or char_length(note) <= 500),
  moderator_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.prayer_rejections enable row level security;
revoke all on public.prayer_rejections from public, anon, authenticated;

create function public.can_moderate_unrejected_prayer(target_prayer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin', false)
    and not exists (
      select 1 from public.prayer_rejections r where r.prayer_id = target_prayer_id
    );
$$;

revoke all on function public.can_moderate_unrejected_prayer(uuid) from public, anon, authenticated;
grant execute on function public.can_moderate_unrejected_prayer(uuid) to anon, authenticated;

drop policy if exists prayer_read on public.prayers;
create policy prayer_read on public.prayers for select to anon, authenticated
  using (
    (church_id is null and is_approved is true)
    or public.is_approved_church_member(church_id)
    or (church_id is null and public.can_moderate_unrejected_prayer(id))
  );

create function public.list_pending_public_prayers()
returns table (id uuid, title text, content text, author_name text, is_anonymous boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if coalesce((select auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin', false) is not true then
    raise exception using message = 'prayer_moderation_forbidden';
  end if;

  return query
  select p.id, p.title::text, p.content::text, p.author_name::text, p.is_anonymous
  from public.prayers p
  where p.church_id is null and p.is_approved is false
    and not exists (select 1 from public.prayer_rejections r where r.prayer_id = p.id)
  order by p.created_at desc;
end;
$$;

create function public.get_my_prayer_rejections()
returns table (prayer_id uuid, reason text, note text)
language sql
stable
security definer
set search_path = ''
as $$
  select r.prayer_id, r.reason, r.note
  from public.prayer_rejections r
  join public.prayers p on p.id = r.prayer_id
  where (select auth.uid()) is not null and p.user_id = (select auth.uid());
$$;

create function public.reject_public_prayer(
  target_prayer_id uuid,
  rejection_reason text,
  rejection_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.prayers%rowtype;
  clean_note text := nullif(btrim(rejection_note), '');
begin
  if coalesce((select auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin', false) is not true then
    raise exception using message = 'prayer_moderation_forbidden';
  end if;
  if rejection_reason is null or rejection_reason not in ('profanity', 'offensive', 'personal_data', 'safety', 'other')
    or (rejection_note is not null and char_length(rejection_note) > 500) then
    raise exception using message = 'prayer_rejection_invalid';
  end if;

  select * into target from public.prayers where id = target_prayer_id for update;
  if not found or target.church_id is not null or target.is_approved is not false
    or exists (select 1 from public.prayer_rejections r where r.prayer_id = target_prayer_id) then
    raise exception using message = 'prayer_moderation_unavailable';
  end if;

  insert into public.prayer_rejections (prayer_id, reason, note, moderator_id)
  values (target_prayer_id, rejection_reason, clean_note, (select auth.uid()));
end;
$$;

create or replace function public.moderate_public_prayer(target_prayer_id uuid, approve boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.prayers%rowtype;
begin
  if coalesce((select auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin', false) is not true then
    raise exception using message = 'prayer_moderation_forbidden';
  end if;
  if approve is distinct from true then
    raise exception using message = 'prayer_approval_invalid';
  end if;

  select * into target from public.prayers where id = target_prayer_id for update;
  if not found or target.church_id is not null or target.is_approved is not false
    or exists (select 1 from public.prayer_rejections r where r.prayer_id = target_prayer_id) then
    raise exception using message = 'prayer_moderation_unavailable';
  end if;
  update public.prayers set is_approved = true where id = target_prayer_id;
end;
$$;

create or replace function public.manage_own_prayer(target_prayer_id uuid, action text)
returns table (updated_status text, updated_expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
begin
  if actor_id is null or action is null or action not in ('answered', 'extend') then
    raise exception using message = 'prayer_manage_invalid';
  end if;

  perform 1 from public.prayers p where p.id = target_prayer_id and p.user_id = actor_id for update;
  return query
  update public.prayers as prayers
  set status = case when action = 'answered' then 'answered' else prayers.status end,
      expires_at = case when action = 'extend' then now() + interval '30 days' else prayers.expires_at end
  where prayers.id = target_prayer_id
    and prayers.user_id = actor_id
    and prayers.status = 'active'
    and not exists (select 1 from public.prayer_rejections r where r.prayer_id = prayers.id)
    and (prayers.church_id is null or public.is_approved_church_member(prayers.church_id))
  returning prayers.status, prayers.expires_at;

  if not found then
    raise exception using message = 'prayer_manage_unavailable';
  end if;
end;
$$;

revoke all on function public.list_pending_public_prayers() from public, anon, authenticated;
revoke all on function public.get_my_prayer_rejections() from public, anon, authenticated;
revoke all on function public.reject_public_prayer(uuid, text, text) from public, anon, authenticated;
grant execute on function public.list_pending_public_prayers() to authenticated;
grant execute on function public.get_my_prayer_rejections() to authenticated;
grant execute on function public.reject_public_prayer(uuid, text, text) to authenticated;
