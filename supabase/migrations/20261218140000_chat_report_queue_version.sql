create function public.chat_report_queue_version()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if coalesce((select auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin', false) is not true then
    raise exception using message = 'chat_moderation_forbidden';
  end if;

  return (
    select pg_catalog.md5(coalesce(pg_catalog.string_agg(id::text, ',' order by id), ''))
    from public.chat_reports
    where status = 'pending'
  );
end;
$$;

revoke all on function public.chat_report_queue_version() from public, anon, authenticated;
grant execute on function public.chat_report_queue_version() to authenticated;
