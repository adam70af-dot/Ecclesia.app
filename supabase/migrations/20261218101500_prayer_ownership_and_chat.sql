create or replace function public.get_contactable_prayer_ids(prayer_ids uuid[])
returns table (prayer_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select prayers.id
  from public.prayers
  where (select auth.uid()) is not null
    and prayers.id = any(prayer_ids)
    and prayers.user_id is not null
    and prayers.user_id <> (select auth.uid())
    and prayers.is_approved is true
    and prayers.is_anonymous is false
    and prayers.is_public is true
    and prayers.status = 'active'
    and prayers.expires_at > now()
    and (
      prayers.church_id is null
      or public.is_approved_church_member(prayers.church_id)
    );
$$;

revoke all on function public.get_contactable_prayer_ids(uuid[])
  from public, anon, authenticated;
grant execute on function public.get_contactable_prayer_ids(uuid[])
  to authenticated;

create or replace function public.manage_own_prayer(
  target_prayer_id uuid,
  action text
)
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

  return query
  update public.prayers as prayers
  set status = case when action = 'answered' then 'answered' else prayers.status end,
      expires_at = case
        when action = 'extend' then now() + interval '30 days'
        else prayers.expires_at
      end
  where prayers.id = target_prayer_id
    and prayers.user_id = actor_id
    and prayers.status = 'active'
    and (
      prayers.church_id is null
      or public.is_approved_church_member(prayers.church_id)
    )
  returning prayers.status, prayers.expires_at;

  if not found then
    raise exception using message = 'prayer_manage_unavailable';
  end if;
end;
$$;

revoke all on function public.manage_own_prayer(uuid, text)
  from public, anon, authenticated;
grant execute on function public.manage_own_prayer(uuid, text)
  to authenticated;
