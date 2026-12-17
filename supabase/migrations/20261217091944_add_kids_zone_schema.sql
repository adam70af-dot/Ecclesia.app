begin;

create table if not exists public.kids_profiles (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles(id) on delete cascade,
  display_name text not null
    check (char_length(btrim(display_name)) between 1 and 80),
  created_at timestamptz not null default now(),
  constraint kids_profiles_id_parent_id_key unique (id, parent_id)
);

create table if not exists public.coloring_pages (
  id uuid primary key default gen_random_uuid(),
  title text not null
    check (char_length(btrim(title)) between 1 and 120),
  description text,
  file_path text not null
    check (
      file_path like '/kids/coloring/%'
      and file_path not like '%..%'
    ),
  file_type text not null
    check (file_type in ('svg', 'pdf')),
  paper_size text not null default 'A4'
    check (paper_size = 'A4'),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.kids_artworks (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.profiles(id) on delete cascade,
  kids_profile_id uuid not null,
  coloring_page_id uuid references public.coloring_pages(id) on delete set null,
  title text not null default 'Moja kolorowanka'
    check (char_length(btrim(title)) between 1 and 120),
  artwork_data text not null
    check (octet_length(artwork_data) <= 5000000),
  created_at timestamptz not null default now(),
  constraint kids_artworks_profile_parent_fkey
    foreign key (kids_profile_id, parent_id)
    references public.kids_profiles(id, parent_id)
    on delete cascade
);

create index if not exists kids_profiles_parent_id_idx
  on public.kids_profiles(parent_id);

create index if not exists kids_artworks_parent_created_idx
  on public.kids_artworks(parent_id, created_at desc);

alter table public.kids_profiles enable row level security;
alter table public.coloring_pages enable row level security;
alter table public.kids_artworks enable row level security;

revoke all on public.kids_profiles, public.coloring_pages, public.kids_artworks
  from anon, authenticated;

grant select, insert, update, delete on public.kids_profiles to authenticated;
grant select on public.coloring_pages to authenticated;
grant select, insert, update, delete on public.kids_artworks to authenticated;

drop policy if exists "Parents manage their kids profiles"
  on public.kids_profiles;
create policy "Parents manage their kids profiles"
  on public.kids_profiles
  for all
  to authenticated
  using (parent_id = (select auth.uid()))
  with check (parent_id = (select auth.uid()));

drop policy if exists "Authenticated users read active coloring pages"
  on public.coloring_pages;
create policy "Authenticated users read active coloring pages"
  on public.coloring_pages
  for select
  to authenticated
  using (is_active);

drop policy if exists "Parents manage their kids artworks"
  on public.kids_artworks;
create policy "Parents manage their kids artworks"
  on public.kids_artworks
  for all
  to authenticated
  using (
    parent_id = (select auth.uid())
    and exists (
      select 1
      from public.kids_profiles as child
      where child.id = kids_profile_id
        and child.parent_id = (select auth.uid())
    )
  )
  with check (
    parent_id = (select auth.uid())
    and exists (
      select 1
      from public.kids_profiles as child
      where child.id = kids_profile_id
        and child.parent_id = (select auth.uid())
    )
  );

insert into public.coloring_pages (
  id,
  title,
  description,
  file_path,
  file_type,
  paper_size
)
values
  (
    'e12a0000-0000-4000-8000-000000000001',
    'Słońce',
    'Prosta kolorowanka ze słońcem.',
    '/kids/coloring/sun.svg',
    'svg',
    'A4'
  ),
  (
    'e12a0000-0000-4000-8000-000000000002',
    'Rybka',
    'Prosta kolorowanka z rybką.',
    '/kids/coloring/fish.svg',
    'svg',
    'A4'
  ),
  (
    'e12a0000-0000-4000-8000-000000000003',
    'Kwiat',
    'Prosta kolorowanka z kwiatem.',
    '/kids/coloring/flower.svg',
    'svg',
    'A4'
  )
on conflict (id) do nothing;

commit;