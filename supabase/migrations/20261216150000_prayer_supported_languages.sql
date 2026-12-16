alter table public.prayers
  add column if not exists language_code text not null default 'PL';

alter table public.prayers
  drop constraint if exists prayers_language_code_check,
  add constraint prayers_language_code_check
    check (language_code in ('PL', 'EN', 'UK', 'DE', 'ES', 'FR', 'IT', 'PT', 'KO', 'CSB', 'RU', 'JA'));

grant select (language_code) on table public.prayers to anon, authenticated;
