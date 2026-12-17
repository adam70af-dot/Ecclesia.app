begin;

alter table public.coloring_pages
  add column story_key text,
  add column difficulty text,
  add column release_date date not null default current_date,
  add column suggested_colors text[] not null
    default array['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5e3c'];

update public.coloring_pages
set
  story_key = 'david-and-lion',
  difficulty = 'hard',
  release_date = '2026-12-14',
  suggested_colors = array[
    '#C49A6C', '#7F8F5A', '#9D5E37', '#D7B56D', '#6FA8C5', '#F3E9D2', '#334155'
  ]
where id = 'e12a0000-0000-4000-8000-000000000004';

update public.coloring_pages
set story_key = 'legacy-sun', difficulty = 'easy', release_date = '2026-12-14',
    is_active = false
where id = 'e12a0000-0000-4000-8000-000000000001';

update public.coloring_pages
set story_key = 'legacy-fish', difficulty = 'easy', release_date = '2026-12-14',
    is_active = false
where id = 'e12a0000-0000-4000-8000-000000000002';

update public.coloring_pages
set story_key = 'legacy-flower', difficulty = 'easy', release_date = '2026-12-14',
    is_active = false
where id = 'e12a0000-0000-4000-8000-000000000003';

alter table public.coloring_pages
  alter column story_key set not null,
  alter column difficulty set not null;

alter table public.coloring_pages
  add constraint coloring_pages_difficulty_check
    check (difficulty in ('easy', 'hard')),
  add constraint coloring_pages_monday_release_check
    check (extract(isodow from release_date) = 1),
  add constraint coloring_pages_suggested_colors_check
    check (cardinality(suggested_colors) between 2 and 12),
  add constraint coloring_pages_story_difficulty_release_key
    unique (story_key, difficulty, release_date);

create index coloring_pages_release_story_idx
  on public.coloring_pages(release_date desc, story_key, difficulty);

drop policy if exists "Anyone reads active coloring pages"
  on public.coloring_pages;
create policy "Anyone reads released coloring pages"
  on public.coloring_pages
  for select
  to anon, authenticated
  using (
    is_active
    and release_date <= (timezone('Europe/Warsaw', now()))::date
  );

insert into public.coloring_pages (
  id, title, description, file_path, file_type, paper_size, print_file_path,
  story_key, difficulty, release_date, suggested_colors
)
values
  (
    'e12a0000-0000-4000-8000-000000000005',
    'Dawid broni owiec',
    'Łatwy poziom: Dawid, owce i spokojny lew.',
    '/kids/coloring/david-easy.png',
    'png',
    'A4',
    '/kids/coloring/david-easy.pdf',
    'david-and-lion',
    'easy',
    '2026-12-14',
    array['#C49A6C', '#7F8F5A', '#9D5E37', '#D7B56D', '#6FA8C5', '#F3E9D2', '#334155']
  ),
  (
    'e12a0000-0000-4000-8000-000000000006',
    'Noe i arka',
    'Łatwy poziom: Noe, arka i para przyjaznych zwierząt.',
    '/kids/coloring/noah-easy.png',
    'png',
    'A4',
    '/kids/coloring/noah-easy.pdf',
    'noah-and-ark',
    'easy',
    '2026-12-14',
    array['#4A90C2', '#76C7C0', '#8B5E3C', '#6B8E4E', '#F2C14E', '#E76F51', '#F7F1DE']
  ),
  (
    'e12a0000-0000-4000-8000-000000000007',
    'Noe i arka',
    'Trudny poziom: szczegółowa arka, rodzina i wiele zwierząt.',
    '/kids/coloring/noah-hard.png',
    'png',
    'A4',
    '/kids/coloring/noah-hard.pdf',
    'noah-and-ark',
    'hard',
    '2026-12-14',
    array['#4A90C2', '#76C7C0', '#8B5E3C', '#6B8E4E', '#F2C14E', '#E76F51', '#F7F1DE']
  ),
  (
    'e12a0000-0000-4000-8000-000000000008',
    'Daniel wśród lwów',
    'Łatwy poziom: Daniel i spokojne lwy w bezpiecznej grocie.',
    '/kids/coloring/daniel-easy.png',
    'png',
    'A4',
    '/kids/coloring/daniel-easy.pdf',
    'daniel-and-lions',
    'easy',
    '2026-12-21',
    array['#D6B77A', '#C58B45', '#8A9A8B', '#6B7F9E', '#7B5B8E', '#F2E6C9', '#4D4438']
  ),
  (
    'e12a0000-0000-4000-8000-000000000009',
    'Daniel wśród lwów',
    'Trudny poziom: Daniel, lwy i szczegółowe skalne wnętrze groty.',
    '/kids/coloring/daniel-hard.png',
    'png',
    'A4',
    '/kids/coloring/daniel-hard.pdf',
    'daniel-and-lions',
    'hard',
    '2026-12-21',
    array['#D6B77A', '#C58B45', '#8A9A8B', '#6B7F9E', '#7B5B8E', '#F2E6C9', '#4D4438']
  ),
  (
    'e12a0000-0000-4000-8000-000000000010',
    'Jonasz i wielka ryba',
    'Łatwy poziom: Jonasz, łagodna wielka ryba i spokojny brzeg.',
    '/kids/coloring/jonah-easy.png',
    'png',
    'A4',
    '/kids/coloring/jonah-easy.pdf',
    'jonah-and-great-fish',
    'easy',
    '2026-12-21',
    array['#287C8E', '#5BB9B1', '#1F4E79', '#E58B5A', '#D8C09A', '#8BAE72', '#F4EBDC']
  ),
  (
    'e12a0000-0000-4000-8000-000000000011',
    'Jonasz i wielka ryba',
    'Trudny poziom: szczegółowa morska scena z Jonaszem i wielką rybą.',
    '/kids/coloring/jonah-hard.png',
    'png',
    'A4',
    '/kids/coloring/jonah-hard.pdf',
    'jonah-and-great-fish',
    'hard',
    '2026-12-21',
    array['#287C8E', '#5BB9B1', '#1F4E79', '#E58B5A', '#D8C09A', '#8BAE72', '#F4EBDC']
  );

commit;
