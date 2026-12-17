begin;

alter table public.coloring_pages
  add column if not exists print_file_path text
  check (
    print_file_path is null
    or (
      print_file_path like '/kids/coloring/%.pdf'
      and print_file_path not like '%..%'
    )
  );

update public.coloring_pages
set print_file_path = '/kids/coloring/sun.pdf'
where id = 'e12a0000-0000-4000-8000-000000000001';

update public.coloring_pages
set print_file_path = '/kids/coloring/fish.pdf'
where id = 'e12a0000-0000-4000-8000-000000000002';

update public.coloring_pages
set print_file_path = '/kids/coloring/flower.pdf'
where id = 'e12a0000-0000-4000-8000-000000000003';

drop policy if exists "Authenticated users read active coloring pages"
  on public.coloring_pages;
drop policy if exists "Anyone reads active coloring pages"
  on public.coloring_pages;
create policy "Anyone reads active coloring pages"
  on public.coloring_pages
  for select
  to anon, authenticated
  using (is_active);

grant select on public.coloring_pages to anon;

commit;
