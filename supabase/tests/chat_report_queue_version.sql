\set ON_ERROR_STOP on
begin;
select plan(1);

insert into auth.users (id) values
  ('00000000-0000-0000-0000-000000000601'),
  ('00000000-0000-0000-0000-000000000602'),
  ('00000000-0000-0000-0000-000000000603');
insert into public.profiles (id, display_name) values
  ('00000000-0000-0000-0000-000000000601', 'Test one'),
  ('00000000-0000-0000-0000-000000000602', 'Test two'),
  ('00000000-0000-0000-0000-000000000603', 'Test moderator')
on conflict (id) do nothing;
insert into public.chat_conversations
  (id, participant_one_id, participant_two_id, initiated_by, context_type, context_id, status)
values
  ('00000000-0000-0000-0000-000000000611', '00000000-0000-0000-0000-000000000601', '00000000-0000-0000-0000-000000000602', '00000000-0000-0000-0000-000000000601', 'prayer_intention', '00000000-0000-0000-0000-000000000621', 'active');
insert into public.chat_messages (id, conversation_id, sender_id, client_message_id, content) values
  ('00000000-0000-0000-0000-000000000631', '00000000-0000-0000-0000-000000000611', '00000000-0000-0000-0000-000000000602', '00000000-0000-0000-0000-000000000641', 'Synthetic message');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000603', true);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000603","role":"authenticated"}', true);
do $$
begin
  begin
    perform public.chat_report_queue_version();
    raise exception 'Ordinary user read moderation queue version';
  exception when others then
    if sqlerrm <> 'chat_moderation_forbidden' then raise; end if;
  end;
end;
$$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000603","role":"authenticated","app_metadata":{"role":"super_admin"}}', true);
create temporary table queue_version_before (value text);
insert into queue_version_before select public.chat_report_queue_version();
reset role;

insert into public.chat_reports (id, conversation_id, message_id, reporter_id, target_user_id, reason)
values ('00000000-0000-0000-0000-000000000651', '00000000-0000-0000-0000-000000000611', '00000000-0000-0000-0000-000000000631', '00000000-0000-0000-0000-000000000601', '00000000-0000-0000-0000-000000000602', 'other');
set local role authenticated;
do $$
begin
  if public.chat_report_queue_version() = (select value from queue_version_before) then
    raise exception 'New report did not change queue version';
  end if;
  update queue_version_before set value = public.chat_report_queue_version();
end;
$$;
reset role;
update public.chat_reports set status = 'resolved' where id = '00000000-0000-0000-0000-000000000651';
set local role authenticated;
do $$
begin
  if public.chat_report_queue_version() = (select value from queue_version_before) then
    raise exception 'Resolved report did not change queue version';
  end if;
end;
$$;
reset role;
do $$
begin
  if has_function_privilege('anon', 'public.chat_report_queue_version()', 'EXECUTE') then
    raise exception 'Anonymous user can read queue version';
  end if;
  if exists (select 1 from public.chat_moderation_access_log where report_id = '00000000-0000-0000-0000-000000000651') then
    raise exception 'Checking the version created an access log';
  end if;
end;
$$;
select pass('Moderation queue version permissions and changes');
select * from finish();
rollback;
