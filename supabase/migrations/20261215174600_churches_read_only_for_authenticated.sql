alter table public.churches enable row level security;

grant usage on schema public to authenticated;
grant select on table public.churches to authenticated;
revoke insert on table public.churches from authenticated;

drop policy if exists "churches_insert_authenticated" on public.churches;

drop policy if exists "churches_select_authenticated" on public.churches;
create policy "churches_select_authenticated"
on public.churches
for select
to authenticated
using (true);
