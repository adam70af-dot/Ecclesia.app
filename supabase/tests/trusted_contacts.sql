\set ON_ERROR_STOP on
begin;
select plan(1);

insert into auth.users (id) values
  ('00000000-0000-0000-0000-000000000501'),
  ('00000000-0000-0000-0000-000000000502'),
  ('00000000-0000-0000-0000-000000000503');
insert into public.profiles (id, display_name) values
  ('00000000-0000-0000-0000-000000000501', 'Test one'),
  ('00000000-0000-0000-0000-000000000502', 'Test two'),
  ('00000000-0000-0000-0000-000000000503', 'Test outsider')
on conflict (id) do nothing;
insert into public.chat_conversations
  (id, participant_one_id, participant_two_id, initiated_by, context_type, context_id, status)
values
  ('00000000-0000-0000-0000-000000000511', '00000000-0000-0000-0000-000000000501', '00000000-0000-0000-0000-000000000502', '00000000-0000-0000-0000-000000000501', 'prayer_intention', '00000000-0000-0000-0000-000000000521', 'active'),
  ('00000000-0000-0000-0000-000000000512', '00000000-0000-0000-0000-000000000501', '00000000-0000-0000-0000-000000000502', '00000000-0000-0000-0000-000000000501', 'prayer_intention', '00000000-0000-0000-0000-000000000522', 'active'),
  ('00000000-0000-0000-0000-000000000513', '00000000-0000-0000-0000-000000000501', '00000000-0000-0000-0000-000000000502', '00000000-0000-0000-0000-000000000501', 'prayer_intention', '00000000-0000-0000-0000-000000000523', 'pending');

set local role authenticated;
do $$
declare
  alice constant uuid := '00000000-0000-0000-0000-000000000501';
  bob constant uuid := '00000000-0000-0000-0000-000000000502';
  outsider constant uuid := '00000000-0000-0000-0000-000000000503';
  first_chat constant uuid := '00000000-0000-0000-0000-000000000511';
  second_chat constant uuid := '00000000-0000-0000-0000-000000000512';
  pending_chat constant uuid := '00000000-0000-0000-0000-000000000513';
begin
  perform set_config('request.jwt.claim.sub', alice::text, true);
  begin
    perform public.request_trusted_contact(pending_chat);
    raise exception 'Pending conversation allowed a trust request';
  exception when others then
    if sqlerrm <> 'chat_trust_unavailable' then raise; end if;
  end;
  perform public.request_trusted_contact(first_chat);
  begin
    perform public.accept_trusted_contact(first_chat);
    raise exception 'Requester accepted their own invitation';
  exception when others then
    if sqlerrm <> 'chat_trust_request_unavailable' then raise; end if;
  end;
  begin
    update public.chat_trusted_contacts set status = 'trusted';
    raise exception 'Direct trust modification allowed';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub', outsider::text, true);
  if exists (select 1 from public.chat_trusted_contacts) then
    raise exception 'Outsider can read trust relation';
  end if;
  begin
    perform public.accept_trusted_contact(first_chat);
    raise exception 'Outsider accepted invitation';
  exception when others then
    if sqlerrm <> 'chat_conversation_unavailable' then raise; end if;
  end;
  perform set_config('request.jwt.claim.sub', bob::text, true);
  if not exists (select 1 from public.chat_trusted_contacts where status = 'pending') then
    raise exception 'Recipient cannot see invitation';
  end if;
  perform public.remove_trusted_contact(second_chat);
  if exists (select 1 from public.chat_trusted_contacts) then
    raise exception 'Declining invitation failed';
  end if;
  perform set_config('request.jwt.claim.sub', alice::text, true);
  perform public.request_trusted_contact(first_chat);
  perform public.remove_trusted_contact(second_chat);
  perform public.request_trusted_contact(first_chat);
  perform set_config('request.jwt.claim.sub', bob::text, true);
  perform public.accept_trusted_contact(second_chat);
  if not exists (select 1 from public.chat_trusted_contacts where status = 'trusted') then
    raise exception 'Mutual trust was not established across conversations';
  end if;
  perform public.remove_trusted_contact(first_chat);
  if exists (select 1 from public.chat_trusted_contacts) then
    raise exception 'Trust revocation failed';
  end if;
  perform set_config('request.jwt.claim.sub', alice::text, true);
  perform public.request_trusted_contact(first_chat);
  perform set_config('request.jwt.claim.sub', bob::text, true);
  perform public.accept_trusted_contact(first_chat);
  perform public.block_chat_user(alice);
  if exists (select 1 from public.chat_trusted_contacts) then
    raise exception 'Blocking did not delete trust';
  end if;
  begin
    perform public.request_trusted_contact(first_chat);
    raise exception 'Blocked conversation allowed invitation';
  exception when others then
    if sqlerrm <> 'chat_trust_unavailable' then raise; end if;
  end;
  perform public.unblock_chat_user(alice);
  if exists (select 1 from public.chat_trusted_contacts) then
    raise exception 'Unblocking restored trust';
  end if;
end;
$$;
reset role;
do $$
begin
  if has_table_privilege('anon', 'public.chat_trusted_contacts', 'SELECT')
    or has_table_privilege('authenticated', 'public.chat_trusted_contacts', 'INSERT,UPDATE,DELETE')
    or has_function_privilege('anon', 'public.request_trusted_contact(uuid)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.lock_chat_trust_partner(uuid,boolean)', 'EXECUTE') then
    raise exception 'Trust permissions are too broad';
  end if;
end;
$$;
select pass('Trusted contact consent, privacy, revocation and blocking');
select * from finish();
rollback;
