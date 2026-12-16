create or replace function public.sync_prayer_support_ids()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.prayer_id is null then
    new.prayer_id = new.prayer_request_id;
  elsif new.prayer_request_id is null then
    new.prayer_request_id = new.prayer_id;
  elsif new.prayer_id <> new.prayer_request_id then
    raise exception 'prayer_id and prayer_request_id must match';
  end if;

  return new;
end;
$$;

drop trigger if exists prayer_supports_sync_ids on public.prayer_supports;
create trigger prayer_supports_sync_ids
before insert or update on public.prayer_supports
for each row
execute function public.sync_prayer_support_ids();

grant delete on table public.prayer_supports to authenticated;

drop policy if exists "prayer_supports_delete_own" on public.prayer_supports;
create policy "prayer_supports_delete_own"
on public.prayer_supports
for delete
to authenticated
using ((select auth.uid()) = user_id);

create or replace function public.decrement_prayer_count_on_support()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.prayers
  set prayer_count = greatest(coalesce(prayer_count, 0) - 1, 0)
  where id = old.prayer_request_id;

  return old;
end;
$$;

drop trigger if exists prayer_supports_decrement_count on public.prayer_supports;
create trigger prayer_supports_decrement_count
after delete on public.prayer_supports
for each row
execute function public.decrement_prayer_count_on_support();
