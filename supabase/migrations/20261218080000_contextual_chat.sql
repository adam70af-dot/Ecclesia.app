begin;

create table public.chat_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  messaging_enabled boolean not null default false,
  consent_version text,
  consented_at timestamptz,
  suspended_until timestamptz,
  updated_at timestamptz not null default now(),
  constraint chat_preferences_enabled_consent_check
    check (
      not messaging_enabled
      or (
        consent_version = 'contextual-messaging-v1'
        and consented_at is not null
      )
    )
);

create table public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  participant_one_id uuid not null references public.profiles (id) on delete cascade,
  participant_two_id uuid not null references public.profiles (id) on delete cascade,
  initiated_by uuid not null references public.profiles (id) on delete cascade,
  context_type text not null
    check (context_type in ('prayer_intention', 'announcement', 'event', 'general_help')),
  context_id uuid not null,
  status text not null default 'pending'
    check (status in ('pending', 'active', 'declined', 'blocked', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  constraint chat_conversations_distinct_participants_check
    check (participant_one_id <> participant_two_id),
  constraint chat_conversations_canonical_participants_check
    check (participant_one_id < participant_two_id),
  constraint chat_conversations_initiator_check
    check (initiated_by in (participant_one_id, participant_two_id)),
  constraint chat_conversations_context_participants_unique
    unique (
      context_type,
      context_id,
      participant_one_id,
      participant_two_id
    )
);

create index chat_conversations_participant_one_idx
  on public.chat_conversations (participant_one_id, last_message_at desc);
create index chat_conversations_participant_two_idx
  on public.chat_conversations (participant_two_id, last_message_at desc);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null
    references public.chat_conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  client_message_id uuid not null,
  content text not null
    check (char_length(btrim(content)) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint chat_messages_sender_idempotency_unique
    unique (sender_id, client_message_id)
);

create index chat_messages_conversation_created_idx
  on public.chat_messages (conversation_id, created_at desc, id desc);

create table public.chat_blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint chat_blocks_distinct_users_check check (blocker_id <> blocked_id)
);

create index chat_blocks_blocked_id_idx on public.chat_blocks (blocked_id, blocker_id);

create table public.chat_reports (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null
    references public.chat_conversations (id) on delete cascade,
  message_id uuid not null references public.chat_messages (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_user_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null
    check (reason in ('harassment', 'threat', 'spam', 'other')),
  details text check (details is null or char_length(details) <= 1000),
  status text not null default 'pending'
    check (status in ('pending', 'resolved')),
  resolution text
    check (resolution is null or resolution in ('no_action', 'warning', 'temporary_pause')),
  review_note text check (review_note is null or char_length(review_note) <= 1000),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint chat_reports_unique_reporter_message unique (reporter_id, message_id)
);

create index chat_reports_pending_created_idx
  on public.chat_reports (status, created_at desc);

create table public.chat_moderation_access_log (
  id uuid primary key default gen_random_uuid(),
  moderator_id uuid not null references public.profiles (id) on delete cascade,
  report_id uuid not null references public.chat_reports (id) on delete cascade,
  accessed_at timestamptz not null default now()
);

alter table public.chat_preferences enable row level security;
alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;
alter table public.chat_blocks enable row level security;
alter table public.chat_reports enable row level security;
alter table public.chat_moderation_access_log enable row level security;

revoke all on public.chat_preferences from public, anon, authenticated;
revoke all on public.chat_conversations from public, anon, authenticated;
revoke all on public.chat_messages from public, anon, authenticated;
revoke all on public.chat_blocks from public, anon, authenticated;
revoke all on public.chat_reports from public, anon, authenticated;
revoke all on public.chat_moderation_access_log from public, anon, authenticated;

grant select on public.chat_preferences to authenticated;
grant select on public.chat_conversations to authenticated;
grant select on public.chat_messages to authenticated;
grant select on public.chat_blocks to authenticated;
grant select on public.chat_reports to authenticated;

create policy chat_preferences_read_own
on public.chat_preferences
for select to authenticated
using ((select auth.uid()) = user_id);

create policy chat_conversations_read_participant
on public.chat_conversations
for select to authenticated
using (
  (select auth.uid()) in (participant_one_id, participant_two_id)
);

create policy chat_messages_read_participant
on public.chat_messages
for select to authenticated
using (
  exists (
    select 1
    from public.chat_conversations as conversations
    where conversations.id = chat_messages.conversation_id
      and (select auth.uid()) in (
        conversations.participant_one_id,
        conversations.participant_two_id
      )
  )
);

create policy chat_blocks_read_involved_user
on public.chat_blocks
for select to authenticated
using (
  (select auth.uid()) in (blocker_id, blocked_id)
);

create policy chat_reports_read_reporter
on public.chat_reports
for select to authenticated
using ((select auth.uid()) = reporter_id);

create or replace function public.set_chat_messaging_enabled(
  enabled boolean,
  consent_version text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
begin
  if actor_id is null then
    raise exception using message = 'chat_auth_required';
  end if;

  if enabled and consent_version is distinct from 'contextual-messaging-v1' then
    raise exception using message = 'chat_consent_version_required';
  end if;

  insert into public.chat_preferences (
    user_id,
    messaging_enabled,
    consent_version,
    consented_at,
    updated_at
  )
  values (
    actor_id,
    enabled,
    case when enabled then consent_version else null end,
    case when enabled then now() else null end,
    now()
  )
  on conflict (user_id) do update
  set messaging_enabled = excluded.messaging_enabled,
      consent_version = case
        when excluded.messaging_enabled then excluded.consent_version
        else public.chat_preferences.consent_version
      end,
      consented_at = case
        when excluded.messaging_enabled then excluded.consented_at
        else public.chat_preferences.consented_at
      end,
      updated_at = now();
end;
$$;

create or replace function public.list_my_chat_conversations()
returns table (
  conversation_id uuid,
  context_type text,
  context_id uuid,
  context_title text,
  status text,
  initiated_by uuid,
  partner_id uuid,
  partner_name text,
  partner_is_anonymous boolean,
  last_message text,
  last_message_at timestamptz,
  unread_count bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    conversations.id,
    conversations.context_type,
    conversations.context_id,
    case conversations.context_type
      when 'prayer_intention' then (
        select prayers.title from public.prayers
        where prayers.id = conversations.context_id
      )
      when 'announcement' then (
        select announcements.title from public.announcements
        where announcements.id = conversations.context_id
      )
      when 'event' then (
        select events.title from public.events
        where events.id = conversations.context_id
      )
      when 'general_help' then (
        select help_items.title from public.help_items
        where help_items.id = conversations.context_id
      )
      else null
    end,
    conversations.status,
    conversations.initiated_by,
    case
      when conversations.participant_one_id = (select auth.uid())
        then conversations.participant_two_id
      else conversations.participant_one_id
    end,
    case
      when conversations.status = 'pending'
        and conversations.initiated_by = (select auth.uid())
        then null
      when conversations.context_type = 'prayer_intention'
        and exists (
          select 1
          from public.prayers
          where prayers.id = conversations.context_id
            and prayers.user_id = case
              when conversations.participant_one_id = (select auth.uid())
                then conversations.participant_two_id
              else conversations.participant_one_id
            end
            and prayers.is_anonymous is true
        )
        then null
      else coalesce(
        nullif(partner.display_name, ''),
        nullif(concat_ws(' ', partner.first_name, partner.last_name), ''),
        'Ecclesia'
      )
    end,
    coalesce(
      conversations.context_type = 'prayer_intention'
      and exists (
        select 1
        from public.prayers
        where prayers.id = conversations.context_id
          and prayers.user_id = case
            when conversations.participant_one_id = (select auth.uid())
              then conversations.participant_two_id
            else conversations.participant_one_id
          end
          and prayers.is_anonymous is true
      ),
      false
    ),
    (
      select left(messages.content, 160)
      from public.chat_messages as messages
      where messages.conversation_id = conversations.id
      order by messages.created_at desc, messages.id desc
      limit 1
    ),
    conversations.last_message_at,
    (
      select count(*)
      from public.chat_messages as messages
      where messages.conversation_id = conversations.id
        and messages.sender_id <> (select auth.uid())
        and messages.read_at is null
    )
  from public.chat_conversations as conversations
  left join public.profiles as partner
    on partner.id = case
      when conversations.participant_one_id = (select auth.uid())
        then conversations.participant_two_id
      else conversations.participant_one_id
    end
  where (select auth.uid()) in (
    conversations.participant_one_id,
    conversations.participant_two_id
  )
  order by conversations.last_message_at desc
  limit 50;
$$;

create or replace function public.list_chat_messages(
  target_conversation_id uuid
)
returns table (
  id uuid,
  sender_id uuid,
  content text,
  created_at timestamptz,
  read_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select messages.id, messages.sender_id, messages.content, messages.created_at, messages.read_at
  from (
    select chat_messages.id, chat_messages.sender_id, chat_messages.content,
      chat_messages.created_at, chat_messages.read_at
    from public.chat_messages
    join public.chat_conversations
      on chat_conversations.id = chat_messages.conversation_id
    where chat_messages.conversation_id = target_conversation_id
      and (select auth.uid()) in (
        chat_conversations.participant_one_id,
        chat_conversations.participant_two_id
      )
    order by chat_messages.created_at desc, chat_messages.id desc
    limit 100
  ) as messages
  order by messages.created_at asc, messages.id asc;
$$;

create or replace function public.send_context_chat_message(
  context_type text,
  context_id uuid,
  content text,
  client_message_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  recipient_id uuid;
  church_id uuid;
  context_title text;
  context_is_visible boolean := false;
  sender_enabled boolean := false;
  recipient_enabled boolean := false;
  sender_suspended_until timestamptz;
  recipient_suspended_until timestamptz;
  low_user_id uuid;
  high_user_id uuid;
  conversation_id uuid;
  conversation_status text;
  conversation_initiator uuid;
  existing_message_conversation_id uuid;
  recent_request_count integer;
begin
  if actor_id is null then
    raise exception using message = 'chat_auth_required';
  end if;

  if content is null
    or char_length(btrim(content)) < 1
    or char_length(content) > 2000
    or client_message_id is null
  then
    raise exception using message = 'chat_message_invalid';
  end if;

  select messages.conversation_id
  into existing_message_conversation_id
  from public.chat_messages as messages
  where messages.sender_id = actor_id
    and messages.client_message_id = send_context_chat_message.client_message_id;

  if existing_message_conversation_id is not null then
    return existing_message_conversation_id;
  end if;

  if context_type = 'prayer_intention' then
    select prayers.user_id, prayers.church_id, prayers.title
    into recipient_id, church_id, context_title
    from public.prayers
    where prayers.id = context_id
      and prayers.is_approved is true
      and prayers.is_anonymous is false
      and prayers.is_public is true
      and prayers.status = 'active'
      and prayers.expires_at > now();

    context_is_visible := found;
    if context_is_visible and church_id is not null then
      context_is_visible := public.is_approved_church_member(church_id);
    end if;
  elsif context_type = 'announcement' then
    select announcements.author_id, announcements.church_id, announcements.title
    into recipient_id, church_id, context_title
    from public.announcements
    where announcements.id = context_id
      and announcements.is_active is true;

    context_is_visible := found;
    if context_is_visible and church_id is not null then
      context_is_visible := public.is_approved_church_member(church_id);
    end if;
  elsif context_type = 'event' then
    select events.created_by, events.church_id, events.title
    into recipient_id, church_id, context_title
    from public.events
    where events.id = context_id
      and (
        events.church_id is null
        or coalesce(events.visibility, 'global') = 'global'
        or public.is_approved_church_member(events.church_id)
      );

    context_is_visible := found;
  elsif context_type = 'general_help' then
    select help_items.user_id, help_items.title
    into recipient_id, context_title
    from public.help_items
    where help_items.id = context_id
      and help_items.status = 'active';

    context_is_visible := found;
  else
    raise exception using message = 'chat_context_invalid';
  end if;

  if not context_is_visible or recipient_id is null or recipient_id = actor_id then
    raise exception using message = 'chat_context_unavailable';
  end if;

  select preferences.messaging_enabled, preferences.suspended_until
  into sender_enabled, sender_suspended_until
  from public.chat_preferences as preferences
  where preferences.user_id = actor_id;

  select preferences.messaging_enabled, preferences.suspended_until
  into recipient_enabled, recipient_suspended_until
  from public.chat_preferences as preferences
  where preferences.user_id = recipient_id;

  if coalesce(sender_enabled, false) is false then
    raise exception using message = 'chat_consent_required';
  end if;

  if coalesce(recipient_enabled, false) is false then
    raise exception using message = 'chat_recipient_unavailable';
  end if;

  if sender_suspended_until > now() or recipient_suspended_until > now() then
    raise exception using message = 'chat_temporarily_unavailable';
  end if;

  low_user_id := least(actor_id, recipient_id);
  high_user_id := greatest(actor_id, recipient_id);
  perform pg_advisory_xact_lock(
    hashtextextended(low_user_id::text || ':' || high_user_id::text, 0)
  );

  if exists (
    select 1
    from public.chat_blocks as blocks
    where (blocks.blocker_id = actor_id and blocks.blocked_id = recipient_id)
      or (blocks.blocker_id = recipient_id and blocks.blocked_id = actor_id)
  ) then
    raise exception using message = 'chat_user_blocked';
  end if;

  select conversations.id, conversations.status, conversations.initiated_by
  into conversation_id, conversation_status, conversation_initiator
  from public.chat_conversations as conversations
  where conversations.context_type = send_context_chat_message.context_type
    and conversations.context_id = send_context_chat_message.context_id
    and conversations.participant_one_id = low_user_id
    and conversations.participant_two_id = high_user_id
  for update;

  if conversation_id is not null then
    if conversation_status = 'active' then
      perform public.send_chat_message(conversation_id, content, client_message_id);
      return conversation_id;
    end if;

    if conversation_status = 'pending' and conversation_initiator <> actor_id then
      raise exception using message = 'chat_request_must_be_accepted';
    end if;

    if conversation_status = 'pending' then
      raise exception using message = 'chat_request_already_sent';
    end if;

    raise exception using message = 'chat_context_unavailable';
  end if;

  select count(*)
  into recent_request_count
  from public.chat_conversations as conversations
  where conversations.initiated_by = actor_id
    and conversations.created_at >= now() - interval '24 hours';

  if recent_request_count >= 20 then
    raise exception using message = 'chat_request_limit_reached';
  end if;

  insert into public.chat_conversations (
    participant_one_id,
    participant_two_id,
    initiated_by,
    context_type,
    context_id,
    status
  )
  values (
    low_user_id,
    high_user_id,
    actor_id,
    context_type,
    context_id,
    'pending'
  )
  returning id into conversation_id;

  insert into public.chat_messages (
    conversation_id,
    sender_id,
    client_message_id,
    content
  )
  values (
    conversation_id,
    actor_id,
    client_message_id,
    btrim(content)
  );

  update public.chat_conversations
  set last_message_at = now(), updated_at = now()
  where id = conversation_id;

  return conversation_id;
end;
$$;

create or replace function public.send_chat_message(
  target_conversation_id uuid,
  content text,
  client_message_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  other_user_id uuid;
  conversation_status text;
  sender_enabled boolean;
  recipient_enabled boolean;
  sender_suspended_until timestamptz;
  recipient_suspended_until timestamptz;
  message_id uuid;
  low_user_id uuid;
  high_user_id uuid;
begin
  if actor_id is null then
    raise exception using message = 'chat_auth_required';
  end if;

  if content is null
    or char_length(btrim(content)) < 1
    or char_length(content) > 2000
    or client_message_id is null
  then
    raise exception using message = 'chat_message_invalid';
  end if;

  select messages.id
  into message_id
  from public.chat_messages as messages
  where messages.sender_id = actor_id
    and messages.client_message_id = send_chat_message.client_message_id;

  if message_id is not null then
    return message_id;
  end if;

  select case
    when conversations.participant_one_id = actor_id then conversations.participant_two_id
    else conversations.participant_one_id
  end
  into other_user_id
  from public.chat_conversations as conversations
  where conversations.id = target_conversation_id
    and actor_id in (
      conversations.participant_one_id,
      conversations.participant_two_id
    );

  if not found then
    raise exception using message = 'chat_conversation_unavailable';
  end if;

  low_user_id := least(actor_id, other_user_id);
  high_user_id := greatest(actor_id, other_user_id);
  perform pg_advisory_xact_lock(
    hashtextextended(low_user_id::text || ':' || high_user_id::text, 0)
  );

  select conversations.status
  into conversation_status
  from public.chat_conversations as conversations
  where conversations.id = target_conversation_id
    and actor_id in (
      conversations.participant_one_id,
      conversations.participant_two_id
    )
  for update;

  if not found or conversation_status <> 'active' then
    raise exception using message = 'chat_conversation_unavailable';
  end if;

  select preferences.messaging_enabled, preferences.suspended_until
  into sender_enabled, sender_suspended_until
  from public.chat_preferences as preferences
  where preferences.user_id = actor_id;

  select preferences.messaging_enabled, preferences.suspended_until
  into recipient_enabled, recipient_suspended_until
  from public.chat_preferences as preferences
  where preferences.user_id = other_user_id;

  if coalesce(sender_enabled, false) is false
    or coalesce(recipient_enabled, false) is false
    or sender_suspended_until > now()
    or recipient_suspended_until > now()
  then
    raise exception using message = 'chat_temporarily_unavailable';
  end if;

  if exists (
    select 1
    from public.chat_blocks as blocks
    where (blocks.blocker_id = actor_id and blocks.blocked_id = other_user_id)
      or (blocks.blocker_id = other_user_id and blocks.blocked_id = actor_id)
  ) then
    raise exception using message = 'chat_user_blocked';
  end if;

  insert into public.chat_messages (
    conversation_id,
    sender_id,
    client_message_id,
    content
  )
  values (
    target_conversation_id,
    actor_id,
    client_message_id,
    btrim(content)
  )
  returning id into message_id;

  update public.chat_conversations
  set last_message_at = now(), updated_at = now()
  where id = target_conversation_id;

  return message_id;
end;
$$;

create or replace function public.respond_to_chat_request(
  target_conversation_id uuid,
  accept_request boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  conversation_row public.chat_conversations%rowtype;
  other_user_id uuid;
  low_user_id uuid;
  high_user_id uuid;
begin
  if actor_id is null then
    raise exception using message = 'chat_auth_required';
  end if;

  select conversations.participant_one_id, conversations.participant_two_id
  into low_user_id, high_user_id
  from public.chat_conversations as conversations
  where conversations.id = target_conversation_id
    and actor_id in (
      conversations.participant_one_id,
      conversations.participant_two_id
    );

  if not found then
    raise exception using message = 'chat_request_unavailable';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(low_user_id::text || ':' || high_user_id::text, 0)
  );

  select *
  into conversation_row
  from public.chat_conversations as conversations
  where conversations.id = target_conversation_id
    and actor_id in (
      conversations.participant_one_id,
      conversations.participant_two_id
    )
  for update;

  if not found
    or conversation_row.status <> 'pending'
    or conversation_row.initiated_by = actor_id
  then
    raise exception using message = 'chat_request_unavailable';
  end if;

  other_user_id := conversation_row.initiated_by;

  if accept_request then
    if not exists (
      select 1 from public.chat_preferences as preferences
      where preferences.user_id = actor_id
        and preferences.messaging_enabled is true
        and (preferences.suspended_until is null or preferences.suspended_until <= now())
    ) or not exists (
      select 1 from public.chat_preferences as preferences
      where preferences.user_id = other_user_id
        and preferences.messaging_enabled is true
        and (preferences.suspended_until is null or preferences.suspended_until <= now())
    ) then
      raise exception using message = 'chat_temporarily_unavailable';
    end if;

    if exists (
      select 1
      from public.chat_blocks as blocks
      where (blocks.blocker_id = actor_id and blocks.blocked_id = other_user_id)
        or (blocks.blocker_id = other_user_id and blocks.blocked_id = actor_id)
    ) then
      raise exception using message = 'chat_user_blocked';
    end if;
  end if;

  update public.chat_conversations
  set status = case when accept_request then 'active' else 'declined' end,
      updated_at = now()
  where id = target_conversation_id;
end;
$$;

create or replace function public.mark_chat_conversation_read(
  target_conversation_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
begin
  if actor_id is null then
    raise exception using message = 'chat_auth_required';
  end if;

  if not exists (
    select 1
    from public.chat_conversations as conversations
    where conversations.id = target_conversation_id
      and actor_id in (
        conversations.participant_one_id,
        conversations.participant_two_id
      )
  ) then
    raise exception using message = 'chat_conversation_unavailable';
  end if;

  update public.chat_messages
  set read_at = now()
  where conversation_id = target_conversation_id
    and sender_id <> actor_id
    and read_at is null;
end;
$$;

create or replace function public.block_chat_user(
  target_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  low_user_id uuid;
  high_user_id uuid;
begin
  if actor_id is null or target_user_id is null or actor_id = target_user_id then
    raise exception using message = 'chat_block_invalid';
  end if;

  if not exists (
    select 1
    from public.chat_conversations as conversations
    where actor_id in (
      conversations.participant_one_id,
      conversations.participant_two_id
    )
      and target_user_id in (
        conversations.participant_one_id,
        conversations.participant_two_id
      )
  ) then
    raise exception using message = 'chat_conversation_unavailable';
  end if;

  low_user_id := least(actor_id, target_user_id);
  high_user_id := greatest(actor_id, target_user_id);
  perform pg_advisory_xact_lock(
    hashtextextended(low_user_id::text || ':' || high_user_id::text, 0)
  );

  insert into public.chat_blocks (blocker_id, blocked_id)
  values (actor_id, target_user_id)
  on conflict do nothing;

  update public.chat_conversations
  set status = 'blocked', updated_at = now()
  where participant_one_id = low_user_id
    and participant_two_id = high_user_id
    and status in ('pending', 'active');
end;
$$;

create or replace function public.unblock_chat_user(
  target_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
begin
  if actor_id is null or target_user_id is null or actor_id = target_user_id then
    raise exception using message = 'chat_block_invalid';
  end if;

  delete from public.chat_blocks
  where blocker_id = actor_id
    and blocked_id = target_user_id;
end;
$$;

create or replace function public.report_chat_message(
  target_message_id uuid,
  report_reason text,
  report_details text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  target_conversation_id uuid;
  target_user_id uuid;
  report_id uuid;
begin
  if actor_id is null then
    raise exception using message = 'chat_auth_required';
  end if;

  if report_reason not in ('harassment', 'threat', 'spam', 'other')
    or (report_details is not null and char_length(report_details) > 1000)
  then
    raise exception using message = 'chat_report_invalid';
  end if;

  select messages.conversation_id, messages.sender_id
  into target_conversation_id, target_user_id
  from public.chat_messages as messages
  join public.chat_conversations as conversations
    on conversations.id = messages.conversation_id
  where messages.id = target_message_id
    and messages.sender_id <> actor_id
    and actor_id in (
      conversations.participant_one_id,
      conversations.participant_two_id
    );

  if not found then
    raise exception using message = 'chat_report_unavailable';
  end if;

  insert into public.chat_reports (
    conversation_id,
    message_id,
    reporter_id,
    target_user_id,
    reason,
    details
  )
  values (
    target_conversation_id,
    target_message_id,
    actor_id,
    target_user_id,
    report_reason,
    nullif(btrim(report_details), '')
  )
  on conflict (reporter_id, message_id) do update
  set reason = excluded.reason,
      details = excluded.details
  returning id into report_id;

  return report_id;
end;
$$;

create or replace function public.list_chat_reports_for_moderation()
returns table (
  report_id uuid,
  conversation_id uuid,
  message_id uuid,
  reporter_id uuid,
  target_user_id uuid,
  reporter_name text,
  target_name text,
  reason text,
  details text,
  message_content text,
  context_type text,
  context_title text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce((select auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin', false) is false then
    raise exception using message = 'chat_moderation_forbidden';
  end if;

  insert into public.chat_moderation_access_log (moderator_id, report_id)
  select (select auth.uid()), reports.id
  from (
    select pending_reports.id
    from public.chat_reports as pending_reports
    where pending_reports.status = 'pending'
    order by pending_reports.created_at asc
    limit 100
  ) as reports;

  return query
  select
    reports.id,
    reports.conversation_id,
    reports.message_id,
    reports.reporter_id,
    reports.target_user_id,
    coalesce(
      nullif(reporter.display_name, ''),
      nullif(concat_ws(' ', reporter.first_name, reporter.last_name), ''),
      'Ecclesia'
    ),
    coalesce(
      nullif(target.display_name, ''),
      nullif(concat_ws(' ', target.first_name, target.last_name), ''),
      'Ecclesia'
    ),
    reports.reason,
    reports.details,
    messages.content,
    conversations.context_type,
    case conversations.context_type
      when 'prayer_intention' then (
        select prayers.title from public.prayers
        where prayers.id = conversations.context_id
      )
      when 'announcement' then (
        select announcements.title from public.announcements
        where announcements.id = conversations.context_id
      )
      when 'event' then (
        select events.title from public.events
        where events.id = conversations.context_id
      )
      when 'general_help' then (
        select help_items.title from public.help_items
        where help_items.id = conversations.context_id
      )
      else null
    end,
    reports.created_at
  from public.chat_reports as reports
  join public.chat_messages as messages on messages.id = reports.message_id
  join public.chat_conversations as conversations
    on conversations.id = reports.conversation_id
  left join public.profiles as reporter on reporter.id = reports.reporter_id
  left join public.profiles as target on target.id = reports.target_user_id
  where reports.status = 'pending'
  order by reports.created_at asc
  limit 100;
end;
$$;

create or replace function public.resolve_chat_report(
  target_report_id uuid,
  resolution text,
  review_note text default null,
  pause_hours integer default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  reported_user_id uuid;
begin
  if coalesce((select auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin', false) is false then
    raise exception using message = 'chat_moderation_forbidden';
  end if;

  if resolution not in ('no_action', 'warning', 'temporary_pause')
    or resolution is null
    or (review_note is not null and char_length(review_note) > 1000)
    or (
      resolution = 'temporary_pause'
      and (pause_hours is null or pause_hours < 1 or pause_hours > 72)
    )
  then
    raise exception using message = 'chat_resolution_invalid';
  end if;

  select reports.target_user_id
  into reported_user_id
  from public.chat_reports as reports
  where reports.id = target_report_id
    and reports.status = 'pending'
  for update;

  if not found then
    raise exception using message = 'chat_report_unavailable';
  end if;

  update public.chat_reports
  set status = 'resolved',
      resolution = resolve_chat_report.resolution,
      review_note = nullif(btrim(resolve_chat_report.review_note), ''),
      reviewed_by = actor_id,
      reviewed_at = now()
  where id = target_report_id;

  if resolution = 'temporary_pause' then
    update public.chat_preferences
    set suspended_until = greatest(
      coalesce(suspended_until, now()),
      now()
    ) + make_interval(hours => pause_hours),
    updated_at = now()
    where user_id = reported_user_id;
  end if;
end;
$$;

revoke all on function public.set_chat_messaging_enabled(boolean, text)
  from public, anon, authenticated;
revoke all on function public.list_my_chat_conversations()
  from public, anon, authenticated;
revoke all on function public.list_chat_messages(uuid)
  from public, anon, authenticated;
revoke all on function public.send_context_chat_message(text, uuid, text, uuid)
  from public, anon, authenticated;
revoke all on function public.send_chat_message(uuid, text, uuid)
  from public, anon, authenticated;
revoke all on function public.respond_to_chat_request(uuid, boolean)
  from public, anon, authenticated;
revoke all on function public.mark_chat_conversation_read(uuid)
  from public, anon, authenticated;
revoke all on function public.block_chat_user(uuid)
  from public, anon, authenticated;
revoke all on function public.unblock_chat_user(uuid)
  from public, anon, authenticated;
revoke all on function public.report_chat_message(uuid, text, text)
  from public, anon, authenticated;
revoke all on function public.list_chat_reports_for_moderation()
  from public, anon, authenticated;
revoke all on function public.resolve_chat_report(uuid, text, text, integer)
  from public, anon, authenticated;

grant execute on function public.set_chat_messaging_enabled(boolean, text)
  to authenticated;
grant execute on function public.list_my_chat_conversations()
  to authenticated;
grant execute on function public.list_chat_messages(uuid)
  to authenticated;
grant execute on function public.send_context_chat_message(text, uuid, text, uuid)
  to authenticated;
grant execute on function public.send_chat_message(uuid, text, uuid)
  to authenticated;
grant execute on function public.respond_to_chat_request(uuid, boolean)
  to authenticated;
grant execute on function public.mark_chat_conversation_read(uuid)
  to authenticated;
grant execute on function public.block_chat_user(uuid)
  to authenticated;
grant execute on function public.unblock_chat_user(uuid)
  to authenticated;
grant execute on function public.report_chat_message(uuid, text, text)
  to authenticated;
grant execute on function public.list_chat_reports_for_moderation()
  to authenticated;
grant execute on function public.resolve_chat_report(uuid, text, text, integer)
  to authenticated;

do $$
begin
  if exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'chat_messages'
    ) then
      alter publication supabase_realtime add table public.chat_messages;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'chat_conversations'
    ) then
      alter publication supabase_realtime add table public.chat_conversations;
    end if;
  end if;
end;
$$;

commit;
