drop function if exists public.increment_prayer_count(uuid);

create function public.increment_prayer_count(prayer_id uuid)
returns integer
language sql
security definer
set search_path = ''
as $$
  update public.prayers
  set prayer_count = coalesce(prayer_count, 0) + 1
  where id = prayer_id
  returning prayer_count;
$$;

revoke all on function public.increment_prayer_count(uuid)
from public, anon, authenticated;
grant execute on function public.increment_prayer_count(uuid)
to anon, authenticated;
