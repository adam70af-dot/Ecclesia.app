alter table public.social_media_posts
  add column if not exists hashtags text[] not null default array[]::text[],
  add column if not exists suggested_image_text text not null default '';
