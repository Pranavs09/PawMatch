-- =============================================================================
-- DEV ONLY — PawMatch public schema reset
-- =============================================================================
-- Use when `00001_initial_schema.sql` fails with "relation already exists".
-- Drops PawMatch tables (CASCADE), then functions and enums, so you can
-- re-run the full migration cleanly.
-- Does NOT delete auth.users — run npm run seed:test-users after migration.
--
-- Steps:
--   1. Supabase → SQL Editor → paste this file → Run
--   2. Paste supabase/migrations/00001_initial_schema.sql → Run
--   3. Locally: npm run seed:test-users && npm run seed:demo
-- =============================================================================

drop trigger if exists on_auth_user_created on auth.users;

drop table if exists public.messages cascade;
drop table if exists public.reviews cascade;
drop table if exists public.payments cascade;
drop table if exists public.caregiver_gallery cascade;
drop table if exists public.favorites cascade;
drop table if exists public.notifications cascade;
drop table if exists public.conversations cascade;
drop table if exists public.bookings cascade;
drop table if exists public.caregiver_availability cascade;
drop table if exists public.caregiver_services cascade;
drop table if exists public.pets cascade;
drop table if exists public.caregiver_profiles cascade;
drop table if exists public.profiles cascade;

drop function if exists public.handle_new_user () cascade;
drop function if exists public.set_updated_at () cascade;
drop function if exists public.is_admin () cascade;

drop type if exists public.service_type cascade;
drop type if exists public.payment_status cascade;
drop type if exists public.booking_status cascade;
drop type if exists public.user_role cascade;
