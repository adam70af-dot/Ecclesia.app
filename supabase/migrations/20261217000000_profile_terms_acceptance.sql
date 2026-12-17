alter table public.profiles
  add column if not exists accepted_terms_at timestamptz,
  add column if not exists terms_version text;
