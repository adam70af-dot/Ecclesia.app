begin;

alter table public.kids_artworks
  add column is_public boolean not null default false,
  add column public_child_name text
    check (
      public_child_name is null
      or char_length(btrim(public_child_name)) between 1 and 40
    ),
  add column public_child_age smallint
    check (public_child_age is null or public_child_age between 0 and 18),
  add column public_approved_at timestamptz,
  add column public_approved_by uuid
    references public.profiles(id) on delete cascade,
  add constraint kids_artworks_public_approval_check
    check (
      (
        not is_public
        and public_child_name is null
        and public_child_age is null
        and public_approved_at is null
        and public_approved_by is null
      )
      or (
        is_public
        and public_approved_at is not null
        and public_approved_by is not null
        and public_approved_by = parent_id
      )
    );

create index kids_artworks_public_idx
  on public.kids_artworks(id)
  where is_public and public_approved_at is not null;

drop policy if exists "Parents manage their kids artworks"
  on public.kids_artworks;

create policy "Parents read their kids artworks"
  on public.kids_artworks
  for select
  to authenticated
  using (parent_id = (select auth.uid()));

create policy "Parents create private kids artworks"
  on public.kids_artworks
  for insert
  to authenticated
  with check (
    parent_id = (select auth.uid())
    and not is_public
    and exists (
      select 1
      from public.kids_profiles as child
      where child.id = kids_profile_id
        and child.parent_id = (select auth.uid())
    )
  );

create policy "Parents update private kids artworks"
  on public.kids_artworks
  for update
  to authenticated
  using (
    parent_id = (select auth.uid())
    and not is_public
  )
  with check (
    parent_id = (select auth.uid())
    and not is_public
  );

create policy "Parents delete their kids artworks"
  on public.kids_artworks
  for delete
  to authenticated
  using (parent_id = (select auth.uid()));

create policy "Anyone reads parent-approved kids artworks"
  on public.kids_artworks
  for select
  to anon, authenticated
  using (
    is_public
    and public_approved_at is not null
    and public_approved_by = parent_id
  );

grant select (
  id, title, artwork_data, public_child_name, public_child_age, is_public
)
  on public.kids_artworks
  to anon;

create or replace function public.publish_kids_artwork(
  p_kids_profile_id uuid,
  p_coloring_page_id uuid,
  p_title text,
  p_artwork_data text,
  p_public_child_name text default null,
  p_public_child_age smallint default null,
  p_parent_consent boolean default false
)
returns public.kids_artworks
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_parent_id uuid := auth.uid();
  saved_artwork public.kids_artworks;
begin
  if current_parent_id is null then
    raise exception 'Authentication is required to publish artwork.';
  end if;

  if p_parent_consent is distinct from true then
    raise exception 'Parent or guardian consent is required to publish artwork.';
  end if;

  if not exists (
    select 1
    from public.kids_profiles as child
    where child.id = p_kids_profile_id
      and child.parent_id = current_parent_id
  ) then
    raise exception 'The selected child profile does not belong to this account.';
  end if;

  if p_public_child_name is not null
    and char_length(btrim(p_public_child_name)) > 40 then
    raise exception 'The public child name must be 40 characters or fewer.';
  end if;

  insert into public.kids_artworks (
    parent_id,
    kids_profile_id,
    coloring_page_id,
    title,
    artwork_data,
    is_public,
    public_child_name,
    public_child_age,
    public_approved_at,
    public_approved_by
  )
  values (
    current_parent_id,
    p_kids_profile_id,
    p_coloring_page_id,
    p_title,
    p_artwork_data,
    true,
    nullif(btrim(p_public_child_name), ''),
    p_public_child_age,
    clock_timestamp(),
    current_parent_id
  )
  returning * into saved_artwork;

  return saved_artwork;
end;
$$;

revoke all on function public.publish_kids_artwork(
  uuid, uuid, text, text, text, smallint, boolean
) from public, anon, authenticated;
grant execute on function public.publish_kids_artwork(
  uuid, uuid, text, text, text, smallint, boolean
) to authenticated;

commit;
