begin;

alter table public.announcements
  alter column author_id drop not null;

alter table public.announcements
  drop constraint if exists announcements_author_id_fkey;

alter table public.announcements
  add constraint announcements_author_id_fkey
  foreign key (author_id)
  references public.profiles (id)
  on delete set null;

alter table public.social_media_posts
  alter column created_by drop not null;

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_user_id uuid := (select auth.uid());
begin
  if target_user_id is null then
    raise exception 'Authentication is required to delete an account.';
  end if;

  update public.prayers
  set
    author_name = 'Anonim',
    is_anonymous = true,
    user_id = null
  where user_id = target_user_id
    and is_public is true
    and is_approved is true;

  delete from public.prayers
  where user_id = target_user_id;

  update public.prayer_requests
  set author_id = null, is_anonymous = true
  where author_id = target_user_id
    and is_public is true
    and status::text = 'approved';

  delete from public.prayer_requests
  where author_id = target_user_id;

  update public.announcements
  set
    author_id = null,
    contact_info = null
  where author_id = target_user_id
    and is_active is true;

  delete from public.announcements
  where author_id = target_user_id;

  update public.help_items
  set
    user_id = null,
    contact_info = null
  where user_id = target_user_id
    and status = 'active';

  delete from public.help_items
  where user_id = target_user_id;

  update public.church_memberships
  set confirmed_by = null
  where confirmed_by = target_user_id;

  delete from public.church_memberships
  where user_id = target_user_id;

  delete from public.church_members
  where user_id = target_user_id;

  delete from public.church_team_members
  where user_id = target_user_id;

  if to_regclass('public.church_leader_invitations') is not null then
    delete from public.church_leader_invitations
    where invited_by = target_user_id
      or auth_user_id = target_user_id;
  end if;

  update public.social_posts_queue
  set approved_by = null
  where approved_by = target_user_id;

  update public.events
  set created_by = null
  where created_by = target_user_id;

  delete from public.social_media_posts
  where created_by = target_user_id
    and status = 'draft';

  update public.social_media_posts
  set created_by = null
  where created_by = target_user_id;

  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'small_groups'
      and column_name = 'created_by'
  ) then
    execute 'delete from public.small_groups where created_by = $1'
      using target_user_id;
  end if;

  delete from public.profiles
  where id = target_user_id;

  delete from auth.users
  where id = target_user_id;

  if not found then
    raise exception 'The authenticated account could not be found.';
  end if;
end;
$$;

revoke all on function public.delete_my_account()
  from public, anon, authenticated;
grant execute on function public.delete_my_account()
  to authenticated;

commit;
