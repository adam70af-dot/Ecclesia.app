alter table public.social_media_posts
  add column if not exists content_fb text not null default '',
  add column if not exists content_ig text not null default '';

update public.social_media_posts
set
  content_fb = facebook_content,
  content_ig = instagram_content
where content_fb = ''
  or content_ig = '';
