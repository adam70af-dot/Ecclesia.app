alter table public.prayer_supports
  add column if not exists prayer_id uuid;

update public.prayer_supports
set prayer_id = prayer_request_id
where prayer_id is distinct from prayer_request_id;

alter table public.prayer_supports
  alter column prayer_id set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'prayer_supports_prayer_id_fkey'
      and conrelid = 'public.prayer_supports'::regclass
  ) then
    alter table public.prayer_supports
      add constraint prayer_supports_prayer_id_fkey
      foreign key (prayer_id)
      references public.prayers(id)
      on delete cascade;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'prayer_supports_prayer_ids_match'
      and conrelid = 'public.prayer_supports'::regclass
  ) then
    alter table public.prayer_supports
      add constraint prayer_supports_prayer_ids_match
      check (prayer_id = prayer_request_id);
  end if;
end
$$;

create unique index if not exists prayer_supports_prayer_id_user_id_unique
  on public.prayer_supports (prayer_id, user_id);
