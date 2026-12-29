-- PawMatch initial schema (PostgreSQL / Supabase)
-- Run via: supabase db push  OR  paste in SQL editor

create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- Enums
create type public.user_role as enum ('owner', 'caregiver', 'admin');
create type public.booking_status as enum (
  'pending',
  'accepted',
  'in_progress',
  'completed',
  'cancelled'
);
create type public.payment_status as enum (
  'requires_payment',
  'authorized',
  'captured',
  'released',
  'refunded',
  'failed'
);
create type public.service_type as enum (
  'dog_walking',
  'pet_sitting',
  'boarding',
  'grooming',
  'daycare',
  'drop_in',
  'training'
);

-- Profiles (1:1 with auth.users)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'owner',
  display_name text,
  avatar_url text,
  phone text,
  address_line1 text,
  address_line2 text,
  city text,
  region text,
  postal_code text,
  country text default 'US',
  latitude double precision,
  longitude double precision,
  stripe_customer_id text,
  push_token text,
  notification_prefs jsonb not null default '{}'::jsonb,
  privacy_prefs jsonb not null default '{}'::jsonb,
  email_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_role_idx on public.profiles (role);
create index profiles_city_idx on public.profiles (city);

-- Caregiver-specific profile
create table public.caregiver_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  headline text,
  bio text,
  experience_years smallint not null default 0 check (experience_years >= 0),
  certifications text[] default array[]::text[],
  is_featured boolean not null default false,
  rating_avg numeric(3, 2) not null default 0 check (rating_avg >= 0 and rating_avg <= 5),
  rating_count integer not null default 0 check (rating_count >= 0),
  response_time_minutes integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index caregiver_profiles_featured_idx on public.caregiver_profiles (is_featured)
where
  is_featured = true;

-- Services offered by caregivers
create table public.caregiver_services (
  id uuid primary key default gen_random_uuid (),
  caregiver_id uuid not null references public.caregiver_profiles (user_id) on delete cascade,
  service_type public.service_type not null,
  title text not null,
  description text,
  base_price_cents integer not null check (base_price_cents >= 0),
  currency text not null default 'usd',
  duration_minutes integer,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index caregiver_services_caregiver_idx on public.caregiver_services (caregiver_id);
create index caregiver_services_type_idx on public.caregiver_services (service_type);
create index caregiver_services_price_idx on public.caregiver_services (base_price_cents);

-- Weekly availability template (extend with specific dates table as needed)
create table public.caregiver_availability (
  id uuid primary key default gen_random_uuid (),
  caregiver_id uuid not null references public.caregiver_profiles (user_id) on delete cascade,
  day_of_week smallint not null check (
    day_of_week between 0 and 6
  ),
  start_time time not null,
  end_time time not null,
  created_at timestamptz not null default now()
);

create index caregiver_availability_caregiver_idx on public.caregiver_availability (caregiver_id);

-- Pets
create table public.pets (
  id uuid primary key default gen_random_uuid (),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  breed text,
  birthdate date,
  weight_kg numeric(6, 2),
  medical_notes text,
  vaccination_status text,
  temperament text,
  photos text[] default array[]::text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index pets_owner_idx on public.pets (owner_id);

-- Bookings
create table public.bookings (
  id uuid primary key default gen_random_uuid (),
  owner_id uuid not null references public.profiles (id) on delete restrict,
  caregiver_id uuid not null references public.caregiver_profiles (user_id) on delete restrict,
  pet_id uuid not null references public.pets (id) on delete restrict,
  service_id uuid not null references public.caregiver_services (id) on delete restrict,
  status public.booking_status not null default 'pending',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  timezone text not null default 'UTC',
  notes text,
  price_subtotal_cents integer not null default 0 check (price_subtotal_cents >= 0),
  platform_fee_cents integer not null default 0 check (platform_fee_cents >= 0),
  total_cents integer not null default 0 check (total_cents >= 0),
  currency text not null default 'usd',
  price_breakdown jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_time_chk check (ends_at > starts_at)
);

create index bookings_owner_idx on public.bookings (owner_id);
create index bookings_caregiver_idx on public.bookings (caregiver_id);
create index bookings_status_idx on public.bookings (status);
create index bookings_starts_idx on public.bookings (starts_at);

-- Conversations (1:1 owner/caregiver per booking thread optional)
create table public.conversations (
  id uuid primary key default gen_random_uuid (),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  caregiver_id uuid not null references public.caregiver_profiles (user_id) on delete cascade,
  booking_id uuid references public.bookings (id) on delete set null,
  last_message_at timestamptz,
  created_at timestamptz not null default now(),
  unique (owner_id, caregiver_id, booking_id)
);

create index conversations_owner_idx on public.conversations (owner_id);
create index conversations_caregiver_idx on public.conversations (caregiver_id);

-- Messages
create table public.messages (
  id uuid primary key default gen_random_uuid (),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text,
  image_url text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint messages_body_chk check (
    body is not null
    or image_url is not null
  )
);

create index messages_conversation_idx on public.messages (conversation_id, created_at desc);

-- Reviews (verified booking: enforced in app + RLS insert rule)
create table public.reviews (
  id uuid primary key default gen_random_uuid (),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  reviewer_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null check (
    rating between 1 and 5
  ),
  comment text,
  created_at timestamptz not null default now(),
  unique (booking_id, reviewer_id)
);

create index reviews_booking_idx on public.reviews (booking_id);

-- Payments / escrow metadata (Stripe ids live here; capture/release via Edge Functions)
create table public.payments (
  id uuid primary key default gen_random_uuid (),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  payer_id uuid not null references public.profiles (id) on delete restrict,
  payee_id uuid not null references public.profiles (id) on delete restrict,
  stripe_payment_intent_id text unique,
  stripe_transfer_id text,
  amount_cents integer not null check (amount_cents >= 0),
  platform_fee_cents integer not null default 0,
  caregiver_payout_cents integer not null default 0,
  currency text not null default 'usd',
  status public.payment_status not null default 'requires_payment',
  receipt_url text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index payments_booking_idx on public.payments (booking_id);

-- Favorites
create table public.favorites (
  owner_id uuid not null references public.profiles (id) on delete cascade,
  caregiver_id uuid not null references public.caregiver_profiles (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner_id, caregiver_id)
);

-- In-app notifications feed (push payloads reference these rows)
create table public.notifications (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_idx on public.notifications (user_id, created_at desc);

-- Gallery images for caregivers (metadata; files in storage)
create table public.caregiver_gallery (
  id uuid primary key default gen_random_uuid (),
  caregiver_id uuid not null references public.caregiver_profiles (user_id) on delete cascade,
  image_url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- updated_at triggers
create or replace function public.set_updated_at ()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before
update on public.profiles for each row
execute function public.set_updated_at ();

create trigger caregiver_profiles_updated_at before
update on public.caregiver_profiles for each row
execute function public.set_updated_at ();

create trigger caregiver_services_updated_at before
update on public.caregiver_services for each row
execute function public.set_updated_at ();

create trigger pets_updated_at before
update on public.pets for each row
execute function public.set_updated_at ();

create trigger bookings_updated_at before
update on public.bookings for each row
execute function public.set_updated_at ();

create trigger payments_updated_at before
update on public.payments for each row
execute function public.set_updated_at ();

-- New user -> profile row
create or replace function public.handle_new_user ()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users for each row
execute function public.handle_new_user ();

-- Helper: auth uid (SECURITY DEFINER avoids infinite RLS recursion when policies call is_admin() while evaluating profiles rows.)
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

-- RLS
alter table public.profiles enable row level security;
alter table public.caregiver_profiles enable row level security;
alter table public.caregiver_services enable row level security;
alter table public.caregiver_availability enable row level security;
alter table public.pets enable row level security;
alter table public.bookings enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.reviews enable row level security;
alter table public.payments enable row level security;
alter table public.favorites enable row level security;
alter table public.notifications enable row level security;
alter table public.caregiver_gallery enable row level security;

-- Profiles policies
create policy "profiles_select_own_or_public_caregiver"
on public.profiles for
select using (
  id = auth.uid ()
  or public.is_admin ()
  or exists (
    select 1
    from public.caregiver_profiles c
    where
      c.user_id = public.profiles.id
  )
);

create policy "profiles_update_own"
on public.profiles for
update using (id = auth.uid ())
with check (id = auth.uid ());

-- Caregiver profiles: public read, owner write
create policy "caregiver_profiles_read"
on public.caregiver_profiles for
select using (true);

create policy "caregiver_profiles_write_own"
on public.caregiver_profiles for all using (user_id = auth.uid ())
with check (user_id = auth.uid ());

-- Services
create policy "caregiver_services_read"
on public.caregiver_services for
select using (active = true or caregiver_id = auth.uid ());

create policy "caregiver_services_write_own"
on public.caregiver_services for all using (caregiver_id = auth.uid ())
with check (caregiver_id = auth.uid ());

-- Availability
create policy "caregiver_availability_read"
on public.caregiver_availability for
select using (true);

create policy "caregiver_availability_write_own"
on public.caregiver_availability for all using (caregiver_id = auth.uid ())
with check (caregiver_id = auth.uid ());

-- Pets: owners only
create policy "pets_owner_all"
on public.pets for all using (owner_id = auth.uid ())
with check (owner_id = auth.uid ());

-- Bookings: participants
create policy "bookings_select_participants"
on public.bookings for
select using (
  owner_id = auth.uid ()
  or caregiver_id = auth.uid ()
  or public.is_admin ()
);

create policy "bookings_insert_owner"
on public.bookings for insert
with check (owner_id = auth.uid ());

create policy "bookings_update_participants"
on public.bookings for
update using (
  owner_id = auth.uid ()
  or caregiver_id = auth.uid ()
);

-- Conversations
create policy "conversations_participants"
on public.conversations for all using (
  owner_id = auth.uid ()
  or caregiver_id = auth.uid ()
)
with check (
  owner_id = auth.uid ()
  or caregiver_id = auth.uid ()
);

-- Messages
create policy "messages_participants_read"
on public.messages for
select using (
  exists (
    select 1
    from public.conversations c
    where
      c.id = conversation_id
      and (
        c.owner_id = auth.uid ()
        or c.caregiver_id = auth.uid ()
      )
  )
);

create policy "messages_participants_insert"
on public.messages for insert
with check (
  sender_id = auth.uid ()
  and exists (
    select 1
    from public.conversations c
    where
      c.id = conversation_id
      and (
        c.owner_id = auth.uid ()
        or c.caregiver_id = auth.uid ()
      )
  )
);

create policy "messages_sender_update_read"
on public.messages for
update using (
  exists (
    select 1
    from public.conversations c
    where
      c.id = conversation_id
      and (
        c.owner_id = auth.uid ()
        or c.caregiver_id = auth.uid ()
      )
  )
);

-- Reviews: reviewer or booking participant read; insert only reviewer on completed booking
create policy "reviews_read_participants"
on public.reviews for
select using (
  exists (
    select 1
    from public.bookings b
    where
      b.id = booking_id
      and (
        b.owner_id = auth.uid ()
        or b.caregiver_id = auth.uid ()
      )
  )
);

create policy "reviews_insert_completed_booking"
on public.reviews for insert
with check (
  reviewer_id = auth.uid ()
  and exists (
    select 1
    from public.bookings b
    where
      b.id = booking_id
      and b.status = 'completed'
      and (
        b.owner_id = auth.uid ()
        or b.caregiver_id = auth.uid ()
      )
  )
);

-- Payments: participants only
create policy "payments_participants"
on public.payments for all using (
  payer_id = auth.uid ()
  or payee_id = auth.uid ()
  or public.is_admin ()
)
with check (
  payer_id = auth.uid ()
  or payee_id = auth.uid ()
  or public.is_admin ()
);

-- Favorites
create policy "favorites_owner"
on public.favorites for all using (owner_id = auth.uid ())
with check (owner_id = auth.uid ());

-- Notifications
create policy "notifications_own"
on public.notifications for all using (user_id = auth.uid ())
with check (user_id = auth.uid ());

-- Gallery
create policy "caregiver_gallery_read"
on public.caregiver_gallery for
select using (true);

create policy "caregiver_gallery_write_own"
on public.caregiver_gallery for all using (caregiver_id = auth.uid ())
with check (caregiver_id = auth.uid ());

-- Enable Realtime for `messages` in Supabase Dashboard: Database → Replication
-- Create Storage buckets in Dashboard: avatars (public), pets (public), chat (private), caregiver-gallery (public)
