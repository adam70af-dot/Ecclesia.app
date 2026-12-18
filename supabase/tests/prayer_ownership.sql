\set ON_ERROR_STOP on
begin;
select plan(1);
insert into auth.users (id) values
  ('00000000-0000-0000-0000-000000000201'),
  ('00000000-0000-0000-0000-000000000202'),
  ('00000000-0000-0000-0000-000000000203');
insert into public.profiles (id, display_name) values
  ('00000000-0000-0000-0000-000000000201', 'Synthetic author'),
  ('00000000-0000-0000-0000-000000000202', 'Synthetic reader'),
  ('00000000-0000-0000-0000-000000000203', 'Synthetic moderator');
insert into public.churches (id, name, city)
values ('00000000-0000-0000-0000-000000000210', 'Synthetic church', 'Test');
insert into public.prayers (id, user_id, title, content, is_approved, is_public, is_anonymous, expires_at, church_id)
values
  ('00000000-0000-0000-0000-000000000211', '00000000-0000-0000-0000-000000000201', 'Valid', 'Test', true, true, false, now() + interval '1 day', null),
  ('00000000-0000-0000-0000-000000000212', null, 'No owner', 'Test', true, true, false, now() + interval '1 day', null),
  ('00000000-0000-0000-0000-000000000213', '00000000-0000-0000-0000-000000000201', 'Anonymous', 'Test', true, true, true, now() + interval '1 day', null),
  ('00000000-0000-0000-0000-000000000214', '00000000-0000-0000-0000-000000000201', 'Unapproved', 'Test', false, true, false, now() + interval '1 day', null),
  ('00000000-0000-0000-0000-000000000215', '00000000-0000-0000-0000-000000000201', 'Expired', 'Test', true, true, false, now() - interval '1 day', null),
  ('00000000-0000-0000-0000-000000000216', '00000000-0000-0000-0000-000000000201', 'Church', 'Test', true, true, false, now() + interval '1 day', '00000000-0000-0000-0000-000000000210');
set local role authenticated;
do $$
declare
  author constant uuid := '00000000-0000-0000-0000-000000000201';
  reader constant uuid := '00000000-0000-0000-0000-000000000202';
  moderator constant uuid := '00000000-0000-0000-0000-000000000203';
  valid_prayer constant uuid := '00000000-0000-0000-0000-000000000211';
  ids uuid[] := array[
    '00000000-0000-0000-0000-000000000211'::uuid,
    '00000000-0000-0000-0000-000000000212'::uuid,
    '00000000-0000-0000-0000-000000000213'::uuid,
    '00000000-0000-0000-0000-000000000214'::uuid,
    '00000000-0000-0000-0000-000000000215'::uuid,
    '00000000-0000-0000-0000-000000000216'::uuid
  ];
  result_ids uuid[];
  new_expiry timestamptz;
begin
  perform set_config('request.jwt.claim.sub', reader::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', reader, 'role', 'authenticated')::text, true);
  select array_agg(prayer_id) into result_ids from public.get_contactable_prayer_ids(ids);
  if result_ids is distinct from array[valid_prayer] then raise exception 'Contactable prayer filtering failed'; end if;
  begin
    perform public.manage_own_prayer(valid_prayer, 'answered');
    raise exception 'Reader changed another user prayer';
  exception when others then
    if sqlerrm <> 'prayer_manage_unavailable' then raise; end if;
  end;
  perform set_config('request.jwt.claim.sub', author::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', author, 'role', 'authenticated')::text, true);
  if exists (select 1 from public.get_contactable_prayer_ids(ids)) then raise exception 'Author can contact their own prayer'; end if;
  select updated_expires_at into new_expiry from public.manage_own_prayer(valid_prayer, 'extend');
  if new_expiry < now() + interval '29 days 23 hours' or new_expiry > now() + interval '30 days 1 minute'
  then raise exception 'Incorrect expiry after extension'; end if;
  begin
    perform public.manage_own_prayer(valid_prayer, 'invalid');
    raise exception 'Invalid action succeeded';
  exception when others then
    if sqlerrm <> 'prayer_manage_invalid' then raise; end if;
  end;
  perform public.manage_own_prayer(valid_prayer, 'answered');
  begin
    perform public.manage_own_prayer(valid_prayer, 'extend');
    raise exception 'Answered prayer was extended';
  exception when others then
    if sqlerrm <> 'prayer_manage_unavailable' then raise; end if;
  end;
  perform set_config('request.jwt.claim.sub', moderator::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', moderator, 'role', 'authenticated', 'app_metadata', json_build_object('role', 'super_admin'))::text, true);
  update public.prayers set status = 'answered' where id = '00000000-0000-0000-0000-000000000212';
  if not found then raise exception 'Moderator cannot manage another prayer'; end if;
end;
$$;
reset role;
do $$
begin
  if has_function_privilege('anon', 'public.get_contactable_prayer_ids(uuid[])', 'execute')
    or has_function_privilege('anon', 'public.manage_own_prayer(uuid,text)', 'execute')
  then raise exception 'Anonymous execution is allowed'; end if;
end;
$$;
select pass('Prayer contact availability and owner permissions');
select * from finish();
rollback;
