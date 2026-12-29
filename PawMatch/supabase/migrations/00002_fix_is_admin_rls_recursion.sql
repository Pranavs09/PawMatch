-- Fix: profiles RLS calls is_admin(), which queried profiles under RLS → infinite recursion.
-- Run once in Supabase SQL Editor if caregivers/home fail to load after 00001.

create or replace function public.is_admin ()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where
      p.id = auth.uid ()
      and p.role = 'admin'
  );
$$;

revoke all on function public.is_admin () from public;
grant execute on function public.is_admin () to anon, authenticated, service_role;
