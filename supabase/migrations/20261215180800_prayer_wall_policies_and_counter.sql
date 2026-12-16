alter table public.prayers enable row level security;

grant usage on schema public to anon, authenticated;
grant select on table public.prayers to anon, authenticated;
grant insert on table public.prayers to authenticated;

drop policy if exists "prayers_select_public" on public.prayers;
create policy "prayers_select_public"
on public.prayers
for select
to anon, authenticated
using (true);

drop policy if exists "prayers_insert_authenticated" on public.prayers;
create policy "prayers_insert_authenticated"
on public.prayers
for insert
to authenticated
with check (true);

create or replace function public.increment_prayer_count(prayer_id uuid)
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
