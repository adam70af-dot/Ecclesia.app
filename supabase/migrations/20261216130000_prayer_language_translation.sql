alter table public.prayers
  add column if not exists language_code text not null default 'PL';

alter table public.prayers
  drop constraint if exists prayers_language_code_check,
  add constraint prayers_language_code_check
    check (language_code in ('PL', 'EN', 'UK', 'DE', 'ES', 'PT', 'KO', 'CSB', 'RU', 'JA'));

grant select (language_code) on table public.prayers to anon, authenticated;

drop function if exists public.get_my_prayers();

create function public.get_my_prayers()
returns table (
  id uuid,
  title text,
  content text,
  author_name text,
  is_anonymous boolean,
  created_at timestamptz,
  prayer_count integer,
  church_id uuid,
  is_public boolean,
  status text,
  expires_at timestamptz,
  language_code text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    prayers.id,
    prayers.title,
    prayers.content,
    prayers.author_name,
    prayers.is_anonymous,
    prayers.created_at,
    prayers.prayer_count,
    prayers.church_id,
    prayers.is_public,
    prayers.status,
    prayers.expires_at,
    prayers.language_code
  from public.prayers
  where prayers.user_id = (select auth.uid())
  order by prayers.created_at desc;
$$;

revoke all on function public.get_my_prayers()
from public, anon, authenticated;
grant execute on function public.get_my_prayers()
to authenticated;
