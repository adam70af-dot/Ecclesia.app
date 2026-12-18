\set ON_ERROR_STOP on
begin;
select plan(1);

insert into auth.users (id) values
  ('00000000-0000-0000-0000-000000000601'),
  ('00000000-0000-0000-0000-000000000602');

insert into public.help_items
  (id, user_id, type, title, description, city, status)
values
  ('00000000-0000-0000-0000-000000000611', '00000000-0000-0000-0000-000000000601', 'offer', 'Active', 'Test', 'Test', 'active'),
  ('00000000-0000-0000-0000-000000000612', '00000000-0000-0000-0000-000000000601', 'offer', 'Archived', 'Test', 'Test', 'archived'),
  ('00000000-0000-0000-0000-000000000613', '00000000-0000-0000-0000-000000000602', 'need', 'Other active', 'Test', 'Test', 'active');

set local role authenticated;
do $$
declare
  author constant uuid := '00000000-0000-0000-0000-000000000601';
  reader constant uuid := '00000000-0000-0000-0000-000000000602';
  active_item constant uuid := '00000000-0000-0000-0000-000000000611';
  archived_item constant uuid := '00000000-0000-0000-0000-000000000612';
  updated_id uuid;
begin
  perform set_config('request.jwt.claim.sub', reader::text, true);
  if not exists (select 1 from public.help_items where id = active_item) then
    raise exception 'Another user cannot read an active listing';
  end if;
  if exists (select 1 from public.help_items where id = archived_item) then
    raise exception 'Another user can read an archived listing';
  end if;
  update public.help_items set status = 'archived' where id = active_item;
  if found then
    raise exception 'Another user can archive a listing';
  end if;

  perform set_config('request.jwt.claim.sub', author::text, true);
  if not exists (select 1 from public.help_items where id = archived_item) then
    raise exception 'Author cannot read their archived listing';
  end if;
  update public.help_items set status = 'archived' where id = active_item
    returning id into updated_id;
  if updated_id is distinct from active_item then
    raise exception 'Author cannot archive and receive the listing ID';
  end if;
  if not exists (select 1 from public.help_items where id = active_item and status = 'archived') then
    raise exception 'Author cannot read the newly archived listing';
  end if;

  perform set_config('request.jwt.claim.sub', reader::text, true);
  if exists (select 1 from public.help_items where id = active_item) then
    raise exception 'Newly archived listing remains visible to another user';
  end if;
end;
$$;

reset role;
select set_config('request.jwt.claim.sub', '', true);
set local role anon;
do $$
begin
  if exists (select 1 from public.help_items where id = '00000000-0000-0000-0000-000000000611') then
    raise exception 'Anonymous users can read an archived listing';
  end if;
  if not exists (select 1 from public.help_items where id = '00000000-0000-0000-0000-000000000613') then
    raise exception 'Anonymous users cannot read an active listing';
  end if;
end;
$$;
reset role;

select pass('Only the author can archive and read archived help listings');
select * from finish();
rollback;
