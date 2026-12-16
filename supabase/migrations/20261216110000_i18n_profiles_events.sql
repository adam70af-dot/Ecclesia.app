alter table public.profiles
  add column if not exists preferred_language text not null default 'PL';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_preferred_language_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_preferred_language_check
      check (preferred_language in ('PL', 'EN', 'UK', 'DE', 'ES', 'PT', 'KO', 'CSB', 'RU'));
  end if;
end
$$;

alter table public.events
  add column if not exists language_code text not null default 'PL',
  add column if not exists has_translation boolean not null default false,
  add column if not exists translation_languages text[] not null default '{}';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'events_language_code_check'
      and conrelid = 'public.events'::regclass
  ) then
    alter table public.events
      add constraint events_language_code_check
      check (language_code in ('PL', 'EN', 'UK', 'DE', 'ES', 'PT', 'KO', 'CSB', 'RU'));
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'events_translation_languages_check'
      and conrelid = 'public.events'::regclass
  ) then
    alter table public.events
      add constraint events_translation_languages_check
      check (
        cardinality(translation_languages) = 0
        or translation_languages <@ array['PL', 'EN', 'UK', 'DE', 'ES', 'PT', 'KO', 'CSB', 'RU']::text[]
      );
  end if;
end
$$;
