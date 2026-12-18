create table public.chat_trusted_contacts (
  participant_one_id uuid not null references public.profiles(id) on delete cascade,
  participant_two_id uuid not null references public.profiles(id) on delete cascade,
  requested_by uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('pending', 'trusted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (participant_one_id, participant_two_id),
  check (participant_one_id < participant_two_id),
  check (requested_by in (participant_one_id, participant_two_id))
);

alter table public.chat_trusted_contacts enable row level security;
revoke all on public.chat_trusted_contacts from public, anon, authenticated;
grant select on public.chat_trusted_contacts to authenticated;

create policy chat_trusted_contacts_read_participant
on public.chat_trusted_contacts for select to authenticated
using ((select auth.uid()) in (participant_one_id, participant_two_id));

create function public.lock_chat_trust_partner(target_conversation_id uuid, require_active boolean)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  partner_id uuid;
begin
  if actor_id is null or require_active is null then
    raise exception using message = 'chat_auth_required';
  end if;

  select case when c.participant_one_id = actor_id then c.participant_two_id else c.participant_one_id end
  into partner_id
  from public.chat_conversations c
  where c.id = target_conversation_id
    and actor_id in (c.participant_one_id, c.participant_two_id);
  if not found then
    raise exception using message = 'chat_conversation_unavailable';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(least(actor_id, partner_id)::text || ':' || greatest(actor_id, partner_id)::text, 0)
  );

  if require_active and (
    not exists (
      select 1 from public.chat_conversations c
      where c.id = target_conversation_id and c.status = 'active'
        and actor_id in (c.participant_one_id, c.participant_two_id)
        and partner_id in (c.participant_one_id, c.participant_two_id)
    )
    or exists (
      select 1 from public.chat_blocks b
      where (b.blocker_id = actor_id and b.blocked_id = partner_id)
        or (b.blocker_id = partner_id and b.blocked_id = actor_id)
    )
  ) then
    raise exception using message = 'chat_trust_unavailable';
  end if;

  return partner_id;
end;
$$;

create function public.request_trusted_contact(target_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  partner_id uuid;
begin
  partner_id := public.lock_chat_trust_partner(target_conversation_id, true);
  insert into public.chat_trusted_contacts (participant_one_id, participant_two_id, requested_by, status)
  values (least(actor_id, partner_id), greatest(actor_id, partner_id), actor_id, 'pending')
  on conflict do nothing;
  if not found then
    raise exception using message = 'chat_trust_already_exists';
  end if;
end;
$$;

create function public.accept_trusted_contact(target_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  partner_id uuid;
begin
  partner_id := public.lock_chat_trust_partner(target_conversation_id, true);
  update public.chat_trusted_contacts
  set status = 'trusted', updated_at = now()
  where participant_one_id = least(actor_id, partner_id)
    and participant_two_id = greatest(actor_id, partner_id)
    and requested_by <> actor_id
    and status = 'pending';
  if not found then
    raise exception using message = 'chat_trust_request_unavailable';
  end if;
end;
$$;

create function public.remove_trusted_contact(target_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  partner_id uuid;
begin
  partner_id := public.lock_chat_trust_partner(target_conversation_id, false);
  delete from public.chat_trusted_contacts
  where participant_one_id = least(actor_id, partner_id)
    and participant_two_id = greatest(actor_id, partner_id);
  if not found then
    raise exception using message = 'chat_trust_unavailable';
  end if;
end;
$$;

create function public.remove_trusted_contact_on_block()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(
    hashtextextended(least(new.blocker_id, new.blocked_id)::text || ':' || greatest(new.blocker_id, new.blocked_id)::text, 0)
  );
  delete from public.chat_trusted_contacts
  where participant_one_id = least(new.blocker_id, new.blocked_id)
    and participant_two_id = greatest(new.blocker_id, new.blocked_id);
  return new;
end;
$$;

create trigger remove_trusted_contact_on_block
after insert on public.chat_blocks
for each row execute function public.remove_trusted_contact_on_block();

revoke all on function public.lock_chat_trust_partner(uuid, boolean) from public, anon, authenticated;
revoke all on function public.remove_trusted_contact_on_block() from public, anon, authenticated;
revoke all on function public.request_trusted_contact(uuid) from public, anon, authenticated;
revoke all on function public.accept_trusted_contact(uuid) from public, anon, authenticated;
revoke all on function public.remove_trusted_contact(uuid) from public, anon, authenticated;
grant execute on function public.request_trusted_contact(uuid) to authenticated;
grant execute on function public.accept_trusted_contact(uuid) to authenticated;
grant execute on function public.remove_trusted_contact(uuid) to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public'
        and tablename = 'chat_trusted_contacts'
    ) then
    alter publication supabase_realtime add table public.chat_trusted_contacts;
  end if;
end;
$$;
