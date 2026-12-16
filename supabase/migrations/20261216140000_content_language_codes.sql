alter table public.help_items
  add column if not exists language_code text not null default 'PL';

alter table public.help_items
  drop constraint if exists help_items_language_code_check,
  add constraint help_items_language_code_check
    check (language_code in ('PL', 'EN', 'UK', 'DE', 'ES', 'PT', 'KO', 'CSB', 'RU', 'JA'));

grant select (language_code) on table public.help_items to anon, authenticated;

alter table public.small_groups
  add column if not exists language_code text not null default 'PL';

alter table public.small_groups
  drop constraint if exists small_groups_language_code_check,
  add constraint small_groups_language_code_check
    check (language_code in ('PL', 'EN', 'UK', 'DE', 'ES', 'PT', 'KO', 'CSB', 'RU', 'JA'));

grant select (language_code) on table public.small_groups to anon, authenticated;
