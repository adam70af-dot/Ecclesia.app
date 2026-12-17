begin;

alter table public.coloring_pages
  drop constraint if exists coloring_pages_file_type_check;

alter table public.coloring_pages
  add constraint coloring_pages_file_type_check
  check (file_type in ('svg', 'pdf', 'png'));

insert into public.coloring_pages (
  id,
  title,
  description,
  file_path,
  file_type,
  paper_size,
  print_file_path
)
values (
  'e12a0000-0000-4000-8000-000000000004',
  'Dawid broni owiec',
  'Szczegółowa kolorowanka biblijna: Dawid, lew i stado owiec.',
  '/kids/coloring/david-sheep-lion.png',
  'png',
  'A4',
  '/kids/coloring/david-sheep-lion.pdf'
)
on conflict (id) do update
set
  title = excluded.title,
  description = excluded.description,
  file_path = excluded.file_path,
  file_type = excluded.file_type,
  paper_size = excluded.paper_size,
  print_file_path = excluded.print_file_path;

commit;
