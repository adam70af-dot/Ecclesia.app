\set ON_ERROR_STOP on
begin;
select plan(1);

insert into auth.users (id) values
  ('00000000-0000-0000-0000-000000000301'),
  ('00000000-0000-0000-0000-000000000302');
insert into public.profiles (id, first_name, last_name) values
  ('00000000-0000-0000-0000-000000000301', null, null),
  ('00000000-0000-0000-0000-000000000302', 'Existing', '');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000301', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000301","role":"authenticated"}', true);
do $$
begin
  update public.profiles set first_name = 'Test', last_name = 'Person'
  where id = '00000000-0000-0000-0000-000000000301';
  if not found then raise exception 'Initial name save failed'; end if;

  update public.profiles set city = 'Synthetic', first_name = 'Test', last_name = 'Person'
  where id = '00000000-0000-0000-0000-000000000301';
  if not found then raise exception 'Unrelated profile update failed'; end if;

  begin
    update public.profiles set first_name = 'Changed'
    where id = '00000000-0000-0000-0000-000000000301';
    raise exception 'First name change was allowed';
  exception when insufficient_privilege then
    if sqlerrm <> 'profile_name_locked' then raise; end if;
  end;
  begin
    update public.profiles set last_name = null
    where id = '00000000-0000-0000-0000-000000000301';
    raise exception 'Last name removal was allowed';
  exception when insufficient_privilege then
    if sqlerrm <> 'profile_name_locked' then raise; end if;
  end;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000301","role":"service_role"}', true);
  begin
    update public.profiles set first_name = 'Changed'
    where id = '00000000-0000-0000-0000-000000000301';
    raise exception 'Authenticated role bypassed the name lock';
  exception when insufficient_privilege then
    if sqlerrm <> 'profile_name_locked' then raise; end if;
  end;
end;
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000302', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000302","role":"authenticated"}', true);
do $$
begin
  update public.profiles set first_name = 'Updated', last_name = 'Complete'
  where id = '00000000-0000-0000-0000-000000000302';
  if not found then raise exception 'Incomplete profile could not be completed'; end if;
end;
$$;

reset role;
set local role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
do $$
begin
  update public.profiles set first_name = 'Corrected'
  where id = '00000000-0000-0000-0000-000000000301';
  if not found then raise exception 'Administrator correction failed'; end if;
end;
$$;
reset role;
select pass('Completed names are protected while initial entry and administrator correction work');
select * from finish();
rollback;
