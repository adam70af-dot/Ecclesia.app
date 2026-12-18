\set ON_ERROR_STOP on
begin;
select plan(1);

insert into auth.users (id) values
  ('00000000-0000-0000-0000-000000000401'),
  ('00000000-0000-0000-0000-000000000402'),
  ('00000000-0000-0000-0000-000000000403');
insert into public.prayers (id, user_id, title, content, is_approved, is_public, is_anonymous, expires_at)
values
  ('00000000-0000-0000-0000-000000000411', '00000000-0000-0000-0000-000000000401', 'Rejected', 'Test', false, true, true, now() + interval '1 day'),
  ('00000000-0000-0000-0000-000000000412', '00000000-0000-0000-0000-000000000402', 'Approved', 'Test', false, true, false, now() + interval '1 day'),
  ('00000000-0000-0000-0000-000000000413', '00000000-0000-0000-0000-000000000401', 'No note', 'Test', false, true, true, now() + interval '1 day'),
  ('00000000-0000-0000-0000-000000000414', '00000000-0000-0000-0000-000000000402', 'Limit', 'Test', false, true, false, now() + interval '1 day');

set local role authenticated;
do $$
declare
  author constant uuid := '00000000-0000-0000-0000-000000000401';
  other_user constant uuid := '00000000-0000-0000-0000-000000000402';
  moderator constant uuid := '00000000-0000-0000-0000-000000000403';
  rejected_id constant uuid := '00000000-0000-0000-0000-000000000411';
  approved_id constant uuid := '00000000-0000-0000-0000-000000000412';
  no_note_id constant uuid := '00000000-0000-0000-0000-000000000413';
  limit_id constant uuid := '00000000-0000-0000-0000-000000000414';
  rejection record;
begin
  perform set_config('request.jwt.claim.sub', author::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', author, 'role', 'authenticated')::text, true);
  if public.can_moderate_unrejected_prayer(approved_id) then
    raise exception 'Ordinary user can inspect moderation status';
  end if;
  begin
    perform public.reject_public_prayer(rejected_id, 'other', null);
    raise exception 'Ordinary user rejected a prayer';
  exception when others then
    if sqlerrm <> 'prayer_moderation_forbidden' then raise; end if;
  end;
  begin
    perform public.list_pending_public_prayers();
    raise exception 'Ordinary user read the moderation queue';
  exception when others then
    if sqlerrm <> 'prayer_moderation_forbidden' then raise; end if;
  end;

  perform set_config('request.jwt.claim.sub', moderator::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', moderator, 'role', 'authenticated', 'app_metadata', json_build_object('role', 'super_admin'))::text, true);
  if (select count(*) from public.list_pending_public_prayers() where id in (rejected_id, approved_id)) <> 2 then
    raise exception 'Pending requests missing from queue';
  end if;
  begin
    perform public.reject_public_prayer(rejected_id, null, null);
    raise exception 'Missing rejection reason accepted';
  exception when others then
    if sqlerrm <> 'prayer_rejection_invalid' then raise; end if;
  end;
  begin
    perform public.reject_public_prayer(rejected_id, 'invalid', null);
    raise exception 'Invalid rejection reason accepted';
  exception when others then
    if sqlerrm <> 'prayer_rejection_invalid' then raise; end if;
  end;
  begin
    perform public.reject_public_prayer(rejected_id, 'other', repeat('x', 501));
    raise exception 'Excessive rejection note accepted';
  exception when others then
    if sqlerrm <> 'prayer_rejection_invalid' then raise; end if;
  end;
  perform public.reject_public_prayer(rejected_id, 'profanity', '  Please revise  ');
  perform public.reject_public_prayer(no_note_id, 'other', '  ');
  perform public.reject_public_prayer(limit_id, 'safety', repeat('x', 500));
  if exists (select 1 from public.list_pending_public_prayers() where id = rejected_id) then
    raise exception 'Rejected prayer remains in queue';
  end if;
  if exists (select 1 from public.prayers where id = rejected_id)
    or not exists (select 1 from public.prayers where id = approved_id) then
    raise exception 'Legacy moderation query exposes a rejected prayer or hides a pending one';
  end if;
  begin
    perform public.moderate_public_prayer(rejected_id, true);
    raise exception 'Rejected prayer was approved';
  exception when others then
    if sqlerrm <> 'prayer_moderation_unavailable' then raise; end if;
  end;
  begin
    perform public.reject_public_prayer(rejected_id, 'other', null);
    raise exception 'Prayer was rejected twice';
  exception when others then
    if sqlerrm <> 'prayer_moderation_unavailable' then raise; end if;
  end;
  perform public.moderate_public_prayer(approved_id, true);
  begin
    perform public.reject_public_prayer(approved_id, 'other', null);
    raise exception 'Approved prayer was rejected';
  exception when others then
    if sqlerrm <> 'prayer_moderation_unavailable' then raise; end if;
  end;

  perform set_config('request.jwt.claim.sub', other_user::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', other_user, 'role', 'authenticated')::text, true);
  if exists (select 1 from public.get_my_prayer_rejections() where prayer_id = rejected_id) then
    raise exception 'Rejection details visible to another user';
  end if;
  if not exists (select 1 from public.get_my_prayer_rejections() where prayer_id = limit_id and length(note) = 500) then
    raise exception 'Maximum-length note was not retained';
  end if;
  perform set_config('request.jwt.claim.sub', author::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', author, 'role', 'authenticated')::text, true);
  select * into rejection from public.get_my_prayer_rejections() where prayer_id = rejected_id;
  if not found or rejection.reason <> 'profanity' or rejection.note <> 'Please revise' then
    raise exception 'Author cannot read the rejection reason and note';
  end if;
  if not exists (select 1 from public.get_my_prayer_rejections() where prayer_id = no_note_id and note is null) then
    raise exception 'Blank optional note was not normalized';
  end if;
  begin
    perform public.manage_own_prayer(rejected_id, 'extend');
    raise exception 'Rejected prayer was extended';
  exception when others then
    if sqlerrm <> 'prayer_manage_unavailable' then raise; end if;
  end;
end;
$$;
reset role;

do $$
begin
  if has_table_privilege('authenticated', 'public.prayer_rejections', 'SELECT')
    or has_function_privilege('anon', 'public.get_my_prayer_rejections()', 'EXECUTE')
    or has_function_privilege('anon', 'public.reject_public_prayer(uuid,text,text)', 'EXECUTE')
    or has_function_privilege('anon', 'public.list_pending_public_prayers()', 'EXECUTE') then
    raise exception 'Rejection details or moderation functions are publicly accessible';
  end if;
  if (select is_approved from public.prayers where id = '00000000-0000-0000-0000-000000000411') is not false
    or (select is_approved from public.prayers where id = '00000000-0000-0000-0000-000000000412') is not true then
    raise exception 'Incorrect publication state';
  end if;
  delete from public.prayers where id = '00000000-0000-0000-0000-000000000411';
  if exists (select 1 from public.prayer_rejections where prayer_id = '00000000-0000-0000-0000-000000000411') then
    raise exception 'Rejection was not removed with its prayer';
  end if;
end;
$$;
select pass('Prayer rejection, approval, validation and privacy');
select * from finish();
rollback;
