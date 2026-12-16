alter table public.church_memberships
  alter column status set default 'pending',
  alter column church_role set default 'member',
  alter column leader_role drop default;

alter table public.church_memberships enable row level security;

drop policy if exists "church_memberships_safe_self_insert"
  on public.church_memberships;

create policy "church_memberships_safe_self_insert"
on public.church_memberships
as restrictive
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and status in ('pending', 'sympathizer')
  and church_role = 'member'
  and leader_role is null
  and is_primary is false
);
