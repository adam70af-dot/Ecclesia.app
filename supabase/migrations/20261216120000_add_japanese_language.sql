alter table public.profiles
  drop constraint if exists profiles_preferred_language_check;

alter table public.profiles
  add constraint profiles_preferred_language_check
  check (preferred_language in ('PL', 'EN', 'UK', 'DE', 'ES', 'PT', 'KO', 'CSB', 'RU', 'JA'));

alter table public.events
  drop constraint if exists events_language_code_check,
  drop constraint if exists events_translation_languages_check;

alter table public.events
  add constraint events_language_code_check
    check (language_code in ('PL', 'EN', 'UK', 'DE', 'ES', 'PT', 'KO', 'CSB', 'RU', 'JA')),
  add constraint events_translation_languages_check
    check (
      cardinality(translation_languages) = 0
      or translation_languages <@ array['PL', 'EN', 'UK', 'DE', 'ES', 'PT', 'KO', 'CSB', 'RU', 'JA']::text[]
    );
