create table if not exists public.social_media_posts (
  id uuid primary key default gen_random_uuid(),
  church_id uuid not null references public.churches (id) on delete cascade,
  created_by uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  source_type text not null
    check (source_type in ('event', 'verse', 'announcement')),
  source_title text not null
    check (char_length(btrim(source_title)) between 1 and 160),
  source_content text not null
    check (char_length(btrim(source_content)) between 1 and 3000),
  source_event_id text,
  source_date timestamptz,
  facebook_content text not null
    check (char_length(btrim(facebook_content)) between 1 and 5000),
  instagram_content text not null
    check (char_length(btrim(instagram_content)) between 1 and 3000),
  visual_title text not null
    check (char_length(btrim(visual_title)) between 1 and 160),
  status text not null default 'draft'
    check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  published_at timestamptz
);

create index if not exists social_media_posts_church_created_at_idx
  on public.social_media_posts (church_id, created_at desc);

alter table public.social_media_posts enable row level security;

revoke all on table public.social_media_posts from public, anon, authenticated;
grant usage on schema public to authenticated;
grant select, insert on table public.social_media_posts to authenticated;

create or replace function public.can_manage_church_social_media(
  target_church_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.church_memberships as memberships
    where memberships.user_id = (select auth.uid())
      and memberships.church_id = target_church_id
      and memberships.status = 'confirmed'
      and (
        memberships.church_role = 'church_admin'
        or (
          memberships.church_role = 'church_leader'
          and memberships.leader_role = 'media'
        )
      )
  );
$$;

revoke all on function public.can_manage_church_social_media(uuid)
from public, anon, authenticated;
grant execute on function public.can_manage_church_social_media(uuid)
to authenticated;

drop policy if exists "social_media_posts_select_authorized"
on public.social_media_posts;
create policy "social_media_posts_select_authorized"
on public.social_media_posts
for select
to authenticated
using (public.can_manage_church_social_media(church_id));

drop policy if exists "social_media_posts_insert_authorized"
on public.social_media_posts;
create policy "social_media_posts_insert_authorized"
on public.social_media_posts
for insert
to authenticated
with check (
  created_by = (select auth.uid())
  and status = 'draft'
  and published_at is null
  and public.can_manage_church_social_media(church_id)
);

create or replace function public.publish_church_social_media_post(
  target_post_id uuid
)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_church_id uuid;
  target_status text;
  published_time timestamptz;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication is required to publish a social media post.';
  end if;

  select posts.church_id, posts.status
  into target_church_id, target_status
  from public.social_media_posts as posts
  where posts.id = target_post_id;

  if target_church_id is null then
    raise exception 'Social media post was not found.';
  end if;

  if not public.can_manage_church_social_media(target_church_id) then
    raise exception 'You are not authorized to publish posts for this church.';
  end if;

  if target_status <> 'draft' then
    raise exception 'Only draft posts can be published.';
  end if;

  update public.social_media_posts as posts
  set
    status = 'published',
    published_at = now()
  where posts.id = target_post_id
    and posts.status = 'draft'
  returning posts.published_at into published_time;

  if published_time is null then
    raise exception 'The draft could not be published.';
  end if;

  return published_time;
end;
$$;

revoke all on function public.publish_church_social_media_post(uuid)
from public, anon;
grant execute on function public.publish_church_social_media_post(uuid)
to authenticated;
