create or replace function public.prevent_profile_name_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (
    (select auth.role()) = 'authenticated'
    or current_user = 'authenticated'
  )
    and btrim(coalesce(old.first_name, '')) <> ''
    and btrim(coalesce(old.last_name, '')) <> ''
    and (
      new.first_name is distinct from old.first_name
      or new.last_name is distinct from old.last_name
    )
  then
    raise exception using
      errcode = '42501',
      message = 'profile_name_locked';
  end if;

  return new;
end;
$$;

revoke all on function public.prevent_profile_name_change()
  from public, anon, authenticated;

create trigger prevent_profile_name_change
before update of first_name, last_name on public.profiles
for each row execute function public.prevent_profile_name_change();
