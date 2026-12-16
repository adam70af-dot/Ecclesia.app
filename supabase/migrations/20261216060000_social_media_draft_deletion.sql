grant delete on table public.social_media_posts to authenticated;

drop policy if exists "social_media_posts_delete_drafts"
on public.social_media_posts;
create policy "social_media_posts_delete_drafts"
on public.social_media_posts
for delete
to authenticated
using (
  status = 'draft'
  and public.can_manage_church_social_media(church_id)
);
