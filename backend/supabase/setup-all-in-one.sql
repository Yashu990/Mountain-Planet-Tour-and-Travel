-- Mountain Planet: complete database setup (all migrations + starter data).
-- Paste this whole file into Supabase → SQL Editor → New query → Run. Safe to run again.

-- ===== migrations/20261124000100_content.sql =====
-- Content: tours, guides and destinations shown in the app.
-- Edit these in Supabase → Table Editor; the app picks up changes on next launch.
-- Anyone can read published rows. Only the dashboard / service role can write.

create table if not exists public.tours (
  slug          text primary key check (slug ~ '^[a-z0-9-]+$'),
  title         text not null,
  region        text not null,
  category      text not null check (category in ('Trekking', 'Peak Climbing', 'Culture', 'Wildlife', 'Adventure', 'Heli Tours')),
  days          int  not null check (days > 0),
  price_usd     int  not null check (price_usd >= 0),
  difficulty    text not null check (difficulty in ('Easy', 'Moderate', 'Challenging', 'Strenuous')),
  max_alt_m     int  not null,
  season        text not null default '',
  img           text not null,            -- '/img/ebc.jpg' (bundled in the app) or a full https:// URL
  ratio         numeric not null default 1,
  rating        numeric(2,1) not null default 5 check (rating between 0 and 5),
  reviews       int  not null default 0,
  group_size    text not null default '',
  tags          text[] not null default '{}',
  summary       text not null default '',
  highlights    text[] not null default '{}',
  itinerary     jsonb not null default '[]',  -- [{ "day": "Day 1", "title": "..." }]
  includes      text[] not null default '{}',
  sort_order    int  not null default 0,
  published     boolean not null default true,
  updated_at    timestamptz not null default now()
);

create table if not exists public.guides (
  slug        text primary key check (slug ~ '^[a-z0-9-]+$'),
  title       text not null,
  kicker      text not null default '',
  img         text not null,
  ratio       numeric not null default 1,
  minutes     int  not null default 3,
  intro       text not null default '',
  sections    jsonb not null default '[]',  -- [{ "h": "Heading", "p": "Paragraph" }]
  sort_order  int  not null default 0,
  published   boolean not null default true,
  updated_at  timestamptz not null default now()
);

create table if not exists public.destinations (
  slug        text primary key check (slug ~ '^[a-z0-9-]+$'),
  name        text not null unique,
  area        text not null check (area in ('Mountains', 'Culture', 'Wildlife')),
  img         text not null,
  alt         text not null default '',   -- display altitude, e.g. '5,364 m'
  fact        text not null default '',
  best        text not null default '',
  q           text not null default '',   -- keyword used to match tours to this place
  story       text not null default '',
  highlights  text[] not null default '{}',
  sort_order  int  not null default 0,
  published   boolean not null default true,
  updated_at  timestamptz not null default now()
);

-- keep updated_at fresh
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists tours_touch on public.tours;
create trigger tours_touch before update on public.tours for each row execute function public.touch_updated_at();
drop trigger if exists guides_touch on public.guides;
create trigger guides_touch before update on public.guides for each row execute function public.touch_updated_at();
drop trigger if exists destinations_touch on public.destinations;
create trigger destinations_touch before update on public.destinations for each row execute function public.touch_updated_at();

alter table public.tours enable row level security;
alter table public.guides enable row level security;
alter table public.destinations enable row level security;

drop policy if exists "read published tours" on public.tours;
create policy "read published tours" on public.tours for select to anon, authenticated using (published);
drop policy if exists "read published guides" on public.guides;
create policy "read published guides" on public.guides for select to anon, authenticated using (published);
drop policy if exists "read published destinations" on public.destinations;
create policy "read published destinations" on public.destinations for select to anon, authenticated using (published);

create index if not exists tours_order_idx on public.tours (sort_order);
create index if not exists guides_order_idx on public.guides (sort_order);
create index if not exists destinations_order_idx on public.destinations (sort_order);

-- ===== migrations/20261124000200_stories.sql =====
-- Traveller Stories (from the website's supabase/stories.sql, extended for the app).
--   * anyone can submit a story + upload photos
--   * new stories are hidden until approved (Table Editor → stories → tick "approved")
--   * visitors only read approved stories; a signed-in author can also see their own pending ones
-- Safe to run on a project that already ran the website's stories.sql.

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 60),
  country text check (char_length(country) <= 60),
  trip text check (char_length(trip) <= 120),
  rating int not null default 5 check (rating between 1 and 5),
  story text not null check (char_length(story) between 1 and 2000),
  photos text[] not null default '{}' check (cardinality(photos) <= 6),
  approved boolean not null default false
);

-- New in the app: link a story to its author when they are signed in.
alter table public.stories add column if not exists user_id uuid references auth.users (id) on delete set null;
create index if not exists stories_approved_idx on public.stories (approved, created_at desc);

alter table public.stories enable row level security;

drop policy if exists "read approved stories" on public.stories;
create policy "read approved stories" on public.stories
  for select to anon, authenticated using (approved = true);

drop policy if exists "authors read own stories" on public.stories;
create policy "authors read own stories" on public.stories
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "submit stories for review" on public.stories;
create policy "submit stories for review" on public.stories
  for insert to anon, authenticated
  with check (approved = false and (user_id is null or user_id = (select auth.uid())));

drop policy if exists "authors delete own stories" on public.stories;
create policy "authors delete own stories" on public.stories
  for delete to authenticated using (user_id = (select auth.uid()));

-- Public bucket for story photos (max 5 MB each, images only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('story-photos', 'story-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "anyone can upload story photos" on storage.objects;
create policy "anyone can upload story photos" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'story-photos');

-- ===== migrations/20261124000300_accounts_saved_enquiries.sql =====
-- Accounts (profiles), saved trips that sync across devices, and trip enquiries.

-- ---------- profiles ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text check (char_length(full_name) <= 80),
  country     text check (char_length(country) <= 60),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

-- Create a profile automatically when someone signs up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 80))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- saved trips ----------
create table if not exists public.saved_trips (
  user_id    uuid not null references auth.users (id) on delete cascade,
  tour_slug  text not null references public.tours (slug) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, tour_slug)
);

alter table public.saved_trips enable row level security;

drop policy if exists "manage own saved trips" on public.saved_trips;
create policy "manage own saved trips" on public.saved_trips
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ---------- trip enquiries ----------
-- Written only by the submit-enquiry Edge Function (service role), which also emails the team.
-- Signed-in users can read their own enquiries.
create table if not exists public.enquiries (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  user_id     uuid references auth.users (id) on delete set null,
  name        text not null check (char_length(name) between 1 and 80),
  email       text not null check (char_length(email) <= 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  country     text check (char_length(country) <= 60),
  start_date  text check (char_length(start_date) <= 60),
  travellers  text check (char_length(travellers) <= 20),
  budget      text check (char_length(budget) <= 40),
  tour_slugs  text[] not null default '{}' check (cardinality(tour_slugs) <= 20),
  message     text check (char_length(message) <= 4000),
  source      text not null default 'app',
  status      text not null default 'new' check (status in ('new', 'replied', 'booked', 'closed')),
  emailed     boolean not null default false
);

create index if not exists enquiries_created_idx on public.enquiries (created_at desc);
create index if not exists enquiries_email_idx on public.enquiries (lower(email), created_at desc);

alter table public.enquiries enable row level security;

drop policy if exists "read own enquiries" on public.enquiries;
create policy "read own enquiries" on public.enquiries for select to authenticated using (user_id = (select auth.uid()));

-- ===== migrations/20261124000400_bookings.sql =====
-- Bookings: hotels, homestays, cabs / vehicles, domestic flights and activity tickets.
-- A booking starts as a request; the team checks availability, sets a price (quote_usd) and
-- confirms it from the dashboard. Created only by the create-booking Edge Function.

create table if not exists public.bookings (
  id          uuid primary key default gen_random_uuid(),
  reference   text not null unique,                 -- shown to the customer, e.g. MP-H-7K3Q9
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  user_id     uuid references auth.users (id) on delete set null,
  kind        text not null check (kind in ('hotel', 'homestay', 'cab', 'flight', 'ticket')),
  status      text not null default 'requested' check (status in ('requested', 'quoted', 'confirmed', 'cancelled', 'completed')),
  -- contact
  name        text not null check (char_length(name) between 1 and 80),
  email       text not null check (char_length(email) <= 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone       text check (char_length(phone) <= 30),
  -- when / where / who
  start_date  date not null,
  end_date    date check (end_date is null or end_date >= start_date),
  start_time  text check (start_time is null or start_time ~ '^\d{2}:\d{2}$'),
  location    text check (char_length(location) <= 120),       -- hotel city, homestay village, pickup point, flight origin, activity
  destination text check (char_length(destination) <= 120),    -- drop-off point, flight destination
  guests      int  not null default 1 check (guests between 1 and 60),
  details     jsonb not null default '{}',                      -- kind-specific choices (rooms, vehicle, comfort level…)
  notes       text check (char_length(notes) <= 2000),
  -- filled in by the team
  quote_usd   int check (quote_usd is null or quote_usd >= 0),
  team_note   text check (char_length(team_note) <= 2000),
  emailed     boolean not null default false
);

create index if not exists bookings_user_idx on public.bookings (user_id, created_at desc);
create index if not exists bookings_status_idx on public.bookings (status, start_date);
create index if not exists bookings_email_idx on public.bookings (lower(email), created_at desc);

drop trigger if exists bookings_touch on public.bookings;
create trigger bookings_touch before update on public.bookings for each row execute function public.touch_updated_at();

alter table public.bookings enable row level security;

drop policy if exists "read own bookings" on public.bookings;
create policy "read own bookings" on public.bookings for select to authenticated using (user_id = (select auth.uid()));

-- Customers may cancel their own booking while it is still a request or a quote.
-- (A function instead of an UPDATE policy, so no other column can be changed.)
create or replace function public.cancel_booking(booking_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  new_status text;
begin
  update public.bookings
     set status = 'cancelled'
   where id = booking_id
     and user_id = (select auth.uid())
     and status in ('requested', 'quoted')
  returning status into new_status;
  if new_status is null then
    raise exception 'This booking can no longer be cancelled in the app. Please contact our team.';
  end if;
  return new_status;
end $$;

revoke all on function public.cancel_booking(uuid) from public, anon;
grant execute on function public.cancel_booking(uuid) to authenticated;

-- ===== migrations/20261124000500_stays.sql =====
-- Stays: partner hotels and homestays shown in the app (Stays list + detail with "Reserve").
-- Rows with is_sample = true are placeholders shipped so the screens work out of the box;
-- the app badges them "Sample". Replace them with real partners and delete the samples.

create table if not exists public.stays (
  slug         text primary key check (slug ~ '^[a-z0-9-]+$'),
  kind         text not null check (kind in ('hotel', 'homestay')),
  name         text not null,
  city         text not null,                        -- e.g. Pokhara, Kathmandu, Ghandruk
  address      text not null default '',
  lat          double precision,
  lng          double precision,
  images       text[] not null default '{}',         -- '/img/...' bundled paths or https:// URLs; first is the cover
  rating       numeric(2,1) check (rating is null or rating between 0 and 5),
  reviews      int not null default 0,
  max_guests   int not null default 2 check (max_guests between 1 and 60),
  bedrooms     int not null default 1,
  beds         int not null default 1,
  baths        int not null default 1,
  price_usd_night int check (price_usd_night is null or price_usd_night >= 0),  -- null = price on request
  amenities    text[] not null default '{}',
  description  text not null default '',
  is_sample    boolean not null default false,
  sort_order   int not null default 0,
  published    boolean not null default true,
  updated_at   timestamptz not null default now()
);

drop trigger if exists stays_touch on public.stays;
create trigger stays_touch before update on public.stays for each row execute function public.touch_updated_at();

alter table public.stays enable row level security;
drop policy if exists "read published stays" on public.stays;
create policy "read published stays" on public.stays for select to anon, authenticated using (published);
create index if not exists stays_order_idx on public.stays (kind, sort_order);

-- A stay booking can point at a listing.
alter table public.bookings add column if not exists stay_slug text references public.stays (slug) on delete set null;

-- ===== migrations/20261124000600_stays_filters.sql =====
-- Extra stay details used by the app's Agoda-style filters.
alter table public.stays add column if not exists star_rating int check (star_rating is null or star_rating between 1 and 5);
alter table public.stays add column if not exists free_cancellation boolean not null default false;
alter table public.stays add column if not exists breakfast_included boolean not null default false;

-- ===== migrations/20261124000700_admin_payments_push_reviews.sql =====
-- Admin role, richer profiles, booking acceptance + payments, push tokens, reviews.

-- ---------- profiles: more fields + role ----------
alter table public.profiles add column if not exists phone text check (char_length(phone) <= 30);
alter table public.profiles add column if not exists nationality text check (char_length(nationality) <= 60);
alter table public.profiles add column if not exists currency text not null default 'USD' check (currency in ('USD', 'NPR', 'INR', 'EUR', 'GBP', 'AUD'));
alter table public.profiles add column if not exists role text not null default 'customer' check (role in ('customer', 'admin'));

-- Customers may edit their own profile but never their role.
revoke update on public.profiles from anon, authenticated;
grant update (full_name, country, phone, nationality, currency) on public.profiles to authenticated;

-- Staff check used by policies and functions. Make someone staff in the dashboard:
--   update public.profiles set role = 'admin' where id = '<user id>';
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- bookings: accept + pay ----------
alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings add constraint bookings_status_check
  check (status in ('requested', 'quoted', 'accepted', 'paid', 'confirmed', 'cancelled', 'completed'));
alter table public.bookings add column if not exists payment_provider text check (payment_provider in ('khalti', 'stripe', 'cash', 'bank'));
alter table public.bookings add column if not exists payment_ref text check (char_length(payment_ref) <= 200);
alter table public.bookings add column if not exists paid_at timestamptz;
alter table public.bookings add column if not exists amount_paid numeric(12,2);
alter table public.bookings add column if not exists amount_currency text;

-- Customer accepts the price the team sent.
create or replace function public.accept_booking(booking_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare s text;
begin
  update public.bookings set status = 'accepted'
   where id = booking_id and user_id = (select auth.uid()) and status = 'quoted' and quote_usd is not null
  returning status into s;
  if s is null then raise exception 'This price can no longer be accepted. Please contact our team.'; end if;
  return s;
end $$;
revoke all on function public.accept_booking(uuid) from public, anon;
grant execute on function public.accept_booking(uuid) to authenticated;

-- Cancelling is also allowed after accepting (before payment).
create or replace function public.cancel_booking(booking_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare new_status text;
begin
  update public.bookings set status = 'cancelled'
   where id = booking_id and user_id = (select auth.uid()) and status in ('requested', 'quoted', 'accepted')
  returning status into new_status;
  if new_status is null then raise exception 'This booking can no longer be cancelled in the app. Please contact our team.'; end if;
  return new_status;
end $$;
revoke all on function public.cancel_booking(uuid) from public, anon;
grant execute on function public.cancel_booking(uuid) to authenticated;

-- ---------- staff access ----------
drop policy if exists "staff read bookings" on public.bookings;
create policy "staff read bookings" on public.bookings for select to authenticated using ((select public.is_admin()));
drop policy if exists "staff update bookings" on public.bookings;
create policy "staff update bookings" on public.bookings for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "staff read enquiries" on public.enquiries;
create policy "staff read enquiries" on public.enquiries for select to authenticated using ((select public.is_admin()));
drop policy if exists "staff update enquiries" on public.enquiries;
create policy "staff update enquiries" on public.enquiries for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "staff read stories" on public.stories;
create policy "staff read stories" on public.stories for select to authenticated using ((select public.is_admin()));
drop policy if exists "staff update stories" on public.stories;
create policy "staff update stories" on public.stories for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "staff delete stories" on public.stories;
create policy "staff delete stories" on public.stories for delete to authenticated using ((select public.is_admin()));

drop policy if exists "staff read profiles" on public.profiles;
create policy "staff read profiles" on public.profiles for select to authenticated using ((select public.is_admin()));

-- ---------- push notification tokens ----------
create table if not exists public.push_tokens (
  token      text primary key check (char_length(token) <= 200),
  user_id    uuid not null references auth.users (id) on delete cascade,
  platform   text check (platform in ('ios', 'android')),
  created_at timestamptz not null default now()
);
alter table public.push_tokens enable row level security;
drop policy if exists "manage own push tokens" on public.push_tokens;
create policy "manage own push tokens" on public.push_tokens for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------- reviews ----------
create table if not exists public.reviews (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  user_id     uuid references auth.users (id) on delete set null,
  name        text not null check (char_length(name) between 1 and 60),
  country     text check (char_length(country) <= 60),
  tour_slug   text references public.tours (slug) on delete cascade,
  stay_slug   text references public.stays (slug) on delete cascade,
  rating      int not null check (rating between 1 and 5),
  text        text not null check (char_length(text) between 10 and 2000),
  approved    boolean not null default false,
  check (num_nonnulls(tour_slug, stay_slug) = 1)
);
create index if not exists reviews_tour_idx on public.reviews (tour_slug, approved, created_at desc);
create index if not exists reviews_stay_idx on public.reviews (stay_slug, approved, created_at desc);
alter table public.reviews enable row level security;

drop policy if exists "read approved reviews" on public.reviews;
create policy "read approved reviews" on public.reviews for select to anon, authenticated using (approved or user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "write own review" on public.reviews;
create policy "write own review" on public.reviews for insert to authenticated with check (user_id = (select auth.uid()) and approved = false);
drop policy if exists "staff moderate reviews" on public.reviews;
create policy "staff moderate reviews" on public.reviews for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "delete own or staff review" on public.reviews;
create policy "delete own or staff review" on public.reviews for delete to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

-- ---------- promo codes ----------
create table if not exists public.promo_codes (
  code         text primary key check (code ~ '^[A-Z0-9-]{3,30}$'),
  percent_off  int not null check (percent_off between 1 and 90),
  active       boolean not null default true,
  expires_on   date,
  note         text
);
alter table public.promo_codes enable row level security;  -- no public policies: checked only by the create-booking function
alter table public.bookings add column if not exists promo_code text references public.promo_codes (code) on delete set null;

-- ===== seed.sql =====
-- GENERATED by scripts/generate-seed.ts from mobile/src/data — do not edit by hand.
-- Re-running it upserts the content, so edits made in the dashboard to these rows are overwritten.

insert into public.tours (slug, title, region, category, days, price_usd, difficulty, max_alt_m, season, img, ratio, rating, reviews, group_size, tags, summary, highlights, itinerary, includes, sort_order) values
  ('everest-base-camp-trek', 'Everest Base Camp Trek', 'Everest (Khumbu)', 'Trekking', 14, 1450, 'Challenging', 5545, 'Mar–May · Sep–Dec', '/img/ebc.jpg', 1.45, 4.9, 412, '1–12', array['everest', 'khumbu', 'sherpa', 'kala patthar', 'namche', 'classic', 'iconic', 'bucket list'], 'Walk in the footsteps of legends through Sherpa villages, ancient monasteries and glacial valleys to the foot of the world’s highest mountain — then catch sunrise over Everest from Kala Patthar.', array['Scenic mountain flight to Lukla', 'Namche Bazaar & Tengboche Monastery', 'Sunrise over Everest from Kala Patthar (5,545m)', 'Stand at Everest Base Camp (5,364m)'], '[{"day":"Day 1","title":"Arrive in Kathmandu, welcome dinner"},{"day":"Day 2","title":"Fly to Lukla, trek to Phakding"},{"day":"Day 3–4","title":"Namche Bazaar + acclimatisation hike"},{"day":"Day 5–6","title":"Tengboche → Dingboche"},{"day":"Day 7","title":"Acclimatisation: Nangkartshang Peak"},{"day":"Day 8–9","title":"Lobuche → Gorak Shep → Everest Base Camp"},{"day":"Day 10","title":"Kala Patthar sunrise, descend to Pheriche"},{"day":"Day 11–12","title":"Return via Namche to Lukla"},{"day":"Day 13–14","title":"Fly to Kathmandu, departure"}]'::jsonb, array['Licensed English-speaking guide', 'Porter service (1 per 2 trekkers)', 'Lukla flights', 'Teahouse lodging & 3 meals daily', 'TIMS & national park permits'], 0),
  ('gokyo-lakes-trek', 'Gokyo Lakes & Gokyo Ri', 'Everest (Khumbu)', 'Trekking', 13, 1350, 'Challenging', 5357, 'Mar–May · Sep–Nov', '/img/gokyo.jpg', 0.72, 4.8, 156, '1–12', array['everest', 'lakes', 'turquoise', 'quiet', 'photography', 'glacier'], 'Trade the crowds for turquoise glacial lakes and the widest Himalayan panorama in Khumbu — four 8,000m giants in one view from Gokyo Ri.', array['Six sacred turquoise Gokyo lakes', 'Ngozumpa — Nepal’s longest glacier', 'Everest, Lhotse, Makalu & Cho Oyu from Gokyo Ri', 'Quieter alternative to EBC'], '[{"day":"Day 1–2","title":"Kathmandu → Lukla → Phakding"},{"day":"Day 3–4","title":"Namche Bazaar & acclimatisation"},{"day":"Day 5–7","title":"Dole → Machhermo → Gokyo"},{"day":"Day 8","title":"Gokyo Ri sunrise & fifth lake"},{"day":"Day 9–12","title":"Descend to Lukla"},{"day":"Day 13","title":"Fly to Kathmandu"}]'::jsonb, array['Licensed guide & porter', 'Lukla flights', 'Teahouse lodging & meals', 'All permits'], 1),
  ('everest-three-passes', 'Everest Three High Passes', 'Everest (Khumbu)', 'Trekking', 19, 1990, 'Strenuous', 5535, 'Apr–May · Oct–Nov', '/img/amadablam.jpg', 1.5, 4.9, 74, '2–10', array['everest', 'passes', 'adventure', 'experienced', 'renjo la', 'cho la', 'kongma la', 'ama dablam'], 'The ultimate Khumbu circuit: cross Kongma La, Cho La and Renjo La, linking Everest Base Camp with Gokyo for the most complete Everest experience.', array['Three passes above 5,300m', 'EBC + Kala Patthar + Gokyo Ri', 'Ama Dablam views all the way', 'Remote Lungden & Thame valleys'], '[{"day":"Day 1–4","title":"Kathmandu → Lukla → Namche"},{"day":"Day 5–8","title":"Dingboche, Chhukung & Kongma La"},{"day":"Day 9–11","title":"Everest Base Camp & Kala Patthar"},{"day":"Day 12–14","title":"Cho La pass to Gokyo"},{"day":"Day 15–16","title":"Renjo La to Lungden"},{"day":"Day 17–19","title":"Thame, Lukla, fly out"}]'::jsonb, array['Experienced high-pass guide', 'Porter', 'Flights', 'Lodging & meals', 'Permits & first-aid kit'], 2),
  ('annapurna-base-camp', 'Annapurna Base Camp Trek', 'Annapurna', 'Trekking', 11, 990, 'Moderate', 4130, 'Mar–May · Sep–Dec', '/img/annapurna.jpg', 0.68, 4.9, 288, '1–14', array['annapurna', 'abc', 'sanctuary', 'machhapuchhre', 'hot springs', 'pokhara', 'rhododendron'], 'Hike through rhododendron forests and Gurung villages into the Annapurna Sanctuary — a natural amphitheatre ringed by 7,000–8,000m peaks.', array['360° amphitheatre of Annapurna Sanctuary', 'Machhapuchhre (Fishtail) Base Camp', 'Natural hot springs at Jhinu Danda', 'Gurung culture in Chhomrong'], '[{"day":"Day 1–2","title":"Kathmandu → Pokhara"},{"day":"Day 3–4","title":"Drive to Nayapul, trek via Ghandruk"},{"day":"Day 5–6","title":"Chhomrong → Bamboo → Deurali"},{"day":"Day 7","title":"MBC → Annapurna Base Camp (4,130m)"},{"day":"Day 8–10","title":"Descend to Jhinu hot springs, Pokhara"},{"day":"Day 11","title":"Return to Kathmandu"}]'::jsonb, array['Licensed guide', 'Porter', 'Tourist bus / private transfer', 'Teahouse lodging & meals', 'ACAP & TIMS permits'], 3),
  ('ghorepani-poon-hill', 'Ghorepani Poon Hill Trek', 'Annapurna', 'Trekking', 5, 490, 'Easy', 3210, 'All year (best Oct–Apr)', '/img/poonhill.jpg', 1.4, 4.8, 331, '1–16', array['short', 'easy', 'family', 'beginner', 'sunrise', 'rhododendron', 'annapurna', 'pokhara', 'kids'], 'Nepal’s favourite short trek. Sunrise from Poon Hill lights up Dhaulagiri and Annapurna — perfect for first-timers and families.', array['Sunrise over Dhaulagiri & Annapurna', 'Blooming rhododendron forests (spring)', 'Magar & Gurung villages', 'Only 5 days from Pokhara'], '[{"day":"Day 1","title":"Pokhara → Nayapul → Tikhedhunga"},{"day":"Day 2","title":"Ulleri stone steps → Ghorepani"},{"day":"Day 3","title":"Poon Hill sunrise → Tadapani"},{"day":"Day 4","title":"Ghandruk village"},{"day":"Day 5","title":"Drive back to Pokhara"}]'::jsonb, array['Guide', 'Pokhara transfers', 'Lodging & meals', 'Permits'], 4),
  ('annapurna-circuit', 'Annapurna Circuit & Thorong La', 'Annapurna', 'Trekking', 14, 1190, 'Challenging', 5416, 'Mar–May · Oct–Nov', '/img/bridge.jpg', 1.5, 4.8, 197, '1–12', array['annapurna', 'circuit', 'thorong la', 'manang', 'muktinath', 'classic', 'suspension bridge'], 'One of the world’s great long-distance treks — subtropical valleys to the arid Tibetan plateau, crowned by the 5,416m Thorong La pass.', array['Cross Thorong La (5,416m)', 'Manang & Tilicho views', 'Sacred Muktinath temple', 'Dramatic suspension bridges'], '[{"day":"Day 1–2","title":"Kathmandu → Besisahar → Chame"},{"day":"Day 3–5","title":"Pisang → Manang (acclimatise)"},{"day":"Day 6–8","title":"Yak Kharka → Thorong Phedi"},{"day":"Day 9","title":"Thorong La → Muktinath"},{"day":"Day 10–12","title":"Jomsom, Marpha apple villages"},{"day":"Day 13–14","title":"Fly to Pokhara, Kathmandu"}]'::jsonb, array['Guide & porter', 'Jeep & flight transfers', 'Lodging & meals', 'ACAP & TIMS permits'], 5),
  ('manaslu-circuit', 'Manaslu Circuit Trek', 'Manaslu', 'Trekking', 14, 1690, 'Challenging', 5106, 'Mar–May · Sep–Nov', '/img/manaslu.jpg', 1.35, 4.9, 98, '2–12', array['manaslu', 'remote', 'off the beaten path', 'restricted', 'larkya la', 'tibetan', 'quiet'], 'A wild, restricted-area circuit around the world’s eighth-highest mountain, with Tibetan-Buddhist villages and the dramatic Larkya La pass.', array['Circle Mt. Manaslu (8,163m)', 'Larkya La pass (5,106m)', 'Tibetan villages of Samagaun & Samdo', 'Far fewer trekkers than Annapurna'], '[{"day":"Day 1–2","title":"Kathmandu → Machha Khola"},{"day":"Day 3–6","title":"Jagat → Deng → Namrung"},{"day":"Day 7–9","title":"Samagaun & acclimatisation"},{"day":"Day 10–11","title":"Samdo → Dharamsala"},{"day":"Day 12","title":"Larkya La → Bimthang"},{"day":"Day 13–14","title":"Dharapani → Kathmandu"}]'::jsonb, array['Restricted area permit', 'Licensed guide (mandatory)', 'Porter', 'Lodging & meals', 'Private jeep'], 6),
  ('langtang-valley', 'Langtang Valley Trek', 'Langtang', 'Trekking', 8, 720, 'Moderate', 4984, 'Mar–May · Sep–Dec', '/img/langtang.jpg', 0.7, 4.7, 143, '1–14', array['langtang', 'short', 'close to kathmandu', 'tamang', 'cheese', 'kyanjin', 'glacier'], 'The “valley of glaciers” just a drive from Kathmandu — Tamang heritage, yak-cheese factories and big views from Tserko Ri.', array['No flight needed', 'Kyanjin Gompa monastery', 'Tserko Ri viewpoint (4,984m)', 'Tamang culture & homestays'], '[{"day":"Day 1","title":"Drive to Syabrubesi"},{"day":"Day 2–3","title":"Lama Hotel → Langtang village"},{"day":"Day 4–5","title":"Kyanjin Gompa, Tserko Ri"},{"day":"Day 6–7","title":"Descend to Syabrubesi"},{"day":"Day 8","title":"Drive to Kathmandu"}]'::jsonb, array['Guide & porter', 'Private jeep', 'Lodging & meals', 'Langtang NP permit'], 7),
  ('upper-mustang', 'Upper Mustang — Forbidden Kingdom', 'Mustang', 'Trekking', 14, 2290, 'Moderate', 4010, 'Mar–Nov (great in monsoon)', '/img/mustang.jpg', 1, 4.9, 61, '2–10', array['mustang', 'lo manthang', 'desert', 'tibetan', 'restricted', 'monsoon', 'caves', 'culture'], 'Journey into the walled city of Lo Manthang — a hidden Tibetan kingdom of red cliffs, sky caves and ancient monasteries in the Himalayan rain shadow.', array['Walled city of Lo Manthang', 'Thousand-year-old sky caves', 'Rain-shadow — ideal monsoon trek', 'Tiji festival (May)'], '[{"day":"Day 1–3","title":"Kathmandu → Pokhara → Jomsom → Kagbeni"},{"day":"Day 4–7","title":"Chele → Syangboche → Charang"},{"day":"Day 8–9","title":"Lo Manthang & Chhoser caves"},{"day":"Day 10–12","title":"Ghami → Kagbeni → Jomsom"},{"day":"Day 13–14","title":"Fly to Pokhara, Kathmandu"}]'::jsonb, array['Restricted area permit', 'Guide & porter', 'Jomsom flights', 'Lodging & meals'], 8),
  ('island-peak-climbing', 'Island Peak Climbing (6,189m)', 'Everest (Khumbu)', 'Peak Climbing', 18, 2650, 'Strenuous', 6189, 'Apr–May · Oct–Nov', '/img/climb.jpg', 1.5, 4.9, 84, '2–8', array['climbing', 'summit', '6000', 'imja tse', 'mountaineering', 'expedition', 'ice axe', 'crampons'], 'Your first Himalayan summit. Combine Everest Base Camp with a guided ascent of Imja Tse, including pre-climb training on fixed ropes.', array['Summit a 6,000m+ peak', 'Pre-climb ice & rope training', 'Everest Base Camp included', 'Expert climbing Sherpa 1:2 ratio'], '[{"day":"Day 1–5","title":"Kathmandu → Lukla → Namche → Dingboche"},{"day":"Day 6–10","title":"EBC & Kala Patthar acclimatisation"},{"day":"Day 11–12","title":"Chhukung → Island Peak Base Camp, training"},{"day":"Day 13","title":"Summit day (6,189m)"},{"day":"Day 14–18","title":"Return to Lukla & Kathmandu"}]'::jsonb, array['Climbing permit', 'Climbing Sherpa', 'Group climbing gear', 'Tented base camp', 'Flights & permits'], 9),
  ('everest-heli-tour', 'Everest Helicopter Tour', 'Everest (Khumbu)', 'Heli Tours', 1, 1250, 'Easy', 5545, 'All year (clear mornings)', '/img/heli.jpg', 0.67, 5, 119, '1–5', array['helicopter', 'luxury', 'one day', 'short', 'no trekking', 'breakfast', 'everest view', 'family', 'senior'], 'See Everest up close in a single morning — fly over the Khumbu, land at Kala Patthar and enjoy breakfast with a view at Everest View Hotel.', array['Landing near Kala Patthar', 'Breakfast at Hotel Everest View', 'No trekking required', 'Back in Kathmandu by lunch'], '[{"day":"06:30","title":"Hotel pickup, Kathmandu domestic terminal"},{"day":"07:30","title":"Fly via Lukla over Khumbu Valley"},{"day":"08:30","title":"Photo landing at Kala Patthar"},{"day":"09:15","title":"Breakfast at Everest View Hotel"},{"day":"11:00","title":"Return to Kathmandu"}]'::jsonb, array['Shared or private charter seat', 'Breakfast', 'Hotel transfers', 'National park fee'], 10),
  ('kathmandu-heritage-tour', 'Kathmandu Valley Heritage Tour', 'Kathmandu Valley', 'Culture', 4, 420, 'Easy', 1400, 'All year', '/img/kathmandu.jpg', 1.5, 4.8, 205, '1–20', array['kathmandu', 'unesco', 'stupa', 'boudhanath', 'swayambhu', 'pashupatinath', 'culture', 'temples', 'family', 'city'], 'Seven UNESCO World Heritage sites in one valley — Boudhanath, Swayambhunath, Pashupatinath and the royal Durbar Squares with a local expert guide.', array['Boudhanath & Swayambhunath stupas', 'Evening aarti at Pashupatinath', 'Patan & Kathmandu Durbar Squares', 'Newari cooking experience'], '[{"day":"Day 1","title":"Arrival, Thamel walking tour"},{"day":"Day 2","title":"Swayambhu, Kathmandu Durbar Sq., Patan"},{"day":"Day 3","title":"Pashupatinath & Boudhanath"},{"day":"Day 4","title":"Newari cooking class, departure"}]'::jsonb, array['Heritage guide', 'Private vehicle', '3★/4★ hotel & breakfast', 'All entrance fees'], 11),
  ('bhaktapur-nagarkot', 'Bhaktapur & Nagarkot Sunrise', 'Kathmandu Valley', 'Culture', 2, 180, 'Easy', 2195, 'All year', '/img/bhaktapur.jpg', 1.5, 4.7, 88, '1–15', array['bhaktapur', 'nagarkot', 'sunrise', 'short', 'pottery', 'nyatapola', 'culture', 'weekend'], 'Wander the medieval city of Bhaktapur, try the famous “king curd”, then watch the Himalaya glow at sunrise from Nagarkot.', array['Nyatapola five-tier temple', 'Pottery square workshop', 'Himalayan sunrise at Nagarkot', 'Juju Dhau (king curd) tasting'], '[{"day":"Day 1","title":"Bhaktapur Durbar Square, drive to Nagarkot"},{"day":"Day 2","title":"Sunrise, Changu Narayan hike, return"}]'::jsonb, array['Guide', 'Private car', 'Resort stay with dinner & breakfast', 'Entrance fees'], 12),
  ('chitwan-jungle-safari', 'Chitwan Jungle Safari', 'Chitwan', 'Wildlife', 3, 350, 'Easy', 150, 'Oct–Mar best', '/img/chitwan.jpg', 0.75, 4.8, 176, '1–20', array['chitwan', 'safari', 'rhino', 'tiger', 'jungle', 'wildlife', 'family', 'kids', 'tharu', 'birds'], 'Track one-horned rhinos and Bengal tigers by jeep and canoe in a UNESCO-listed jungle, with Tharu cultural evenings by the river.', array['Jeep safari in Chitwan National Park', 'Canoe ride on the Rapti River', 'Jungle walk with naturalists', 'Tharu stick dance evening'], '[{"day":"Day 1","title":"Drive / fly to Chitwan, Tharu village walk"},{"day":"Day 2","title":"Canoe ride, jungle walk, jeep safari"},{"day":"Day 3","title":"Bird watching, depart"}]'::jsonb, array['Jungle lodge with all meals', 'Naturalist guide', 'Park permits', 'All safari activities'], 13),
  ('pokhara-lakeside-retreat', 'Pokhara Lakeside Retreat', 'Pokhara', 'Culture', 4, 380, 'Easy', 1600, 'All year', '/img/pokhara.jpg', 1, 4.7, 132, '1–20', array['pokhara', 'lake', 'relax', 'honeymoon', 'yoga', 'boating', 'sarangkot', 'family', 'couple'], 'Slow down beside Phewa Lake — boat to Tal Barahi temple, catch sunrise from Sarangkot and unwind with lakeside yoga.', array['Sarangkot sunrise', 'Boating on Phewa Lake', 'World Peace Pagoda', 'Optional yoga & spa'], '[{"day":"Day 1","title":"Fly / drive to Pokhara, lakeside evening"},{"day":"Day 2","title":"Sarangkot sunrise, Peace Pagoda, boating"},{"day":"Day 3","title":"Caves, waterfalls & free afternoon"},{"day":"Day 4","title":"Return to Kathmandu"}]'::jsonb, array['Lakeside hotel & breakfast', 'Private transfers', 'City guide', 'Boat ride'], 14),
  ('pokhara-paragliding', 'Paragliding over Pokhara', 'Pokhara', 'Adventure', 1, 95, 'Easy', 1600, 'Sep–May', '/img/paragliding.jpg', 1.5, 4.9, 264, '1+', array['paragliding', 'adventure', 'adrenaline', 'pokhara', 'one day', 'fly', 'short'], 'Soar from Sarangkot over Phewa Lake with the Annapurnas on the horizon — tandem flights with certified pilots, no experience needed.', array['30-min tandem flight', 'Annapurna & Fishtail views', 'GoPro photos & video', 'Certified pilots'], '[{"day":"Morning","title":"Pickup from Lakeside, drive to Sarangkot"},{"day":"Flight","title":"30 minutes of soaring over Phewa Lake"},{"day":"Landing","title":"Touch down at Lakeside"}]'::jsonb, array['Tandem pilot', 'Insurance', 'Transfers', 'Photos & video'], 15),
  ('trishuli-rafting', 'Trishuli River Rafting', 'Trishuli', 'Adventure', 2, 150, 'Easy', 500, 'Sep–Dec · Mar–May', '/img/rafting.jpg', 1, 4.6, 71, '4–16', array['rafting', 'river', 'adventure', 'camping', 'adrenaline', 'friends', 'weekend'], 'Grade III+ rapids, beach camping and bonfire nights on Nepal’s most popular whitewater river — conveniently en route to Pokhara or Chitwan.', array['Grade III–IV rapids', 'Riverside beach camp', 'Professional river guides', 'Combine with Chitwan or Pokhara'], '[{"day":"Day 1","title":"Drive to Charaudi, raft, beach camp"},{"day":"Day 2","title":"Morning rapids, continue to Pokhara/Chitwan"}]'::jsonb, array['Rafting gear & safety kayaker', 'Camping & meals', 'River guides', 'Transfers'], 16),
  ('lumbini-pilgrimage', 'Lumbini — Birthplace of Buddha', 'Lumbini', 'Culture', 3, 320, 'Easy', 150, 'Oct–Mar', '/img/lumbini.jpg', 1, 4.7, 54, '1–20', array['lumbini', 'buddha', 'pilgrimage', 'spiritual', 'meditation', 'monastery', 'unesco', 'peace'], 'A peaceful pilgrimage to the sacred garden where Siddhartha Gautama was born, with monasteries built by Buddhist nations from around the world.', array['Maya Devi Temple & Ashoka Pillar', 'International monastic zone', 'Morning meditation', 'Tilaurakot ancient palace ruins'], '[{"day":"Day 1","title":"Fly to Bhairahawa, evening at sacred garden"},{"day":"Day 2","title":"Maya Devi temple, monasteries by bicycle"},{"day":"Day 3","title":"Tilaurakot, return"}]'::jsonb, array['Hotel & breakfast', 'Guide', 'Flights', 'Entrance fees'], 17)
on conflict (slug) do update set title = excluded.title, region = excluded.region, category = excluded.category, days = excluded.days, price_usd = excluded.price_usd, difficulty = excluded.difficulty, max_alt_m = excluded.max_alt_m, season = excluded.season, img = excluded.img, ratio = excluded.ratio, rating = excluded.rating, reviews = excluded.reviews, group_size = excluded.group_size, tags = excluded.tags, summary = excluded.summary, highlights = excluded.highlights, itinerary = excluded.itinerary, includes = excluded.includes, sort_order = excluded.sort_order;

insert into public.guides (slug, title, kicker, img, ratio, minutes, intro, sections, sort_order) values
  ('best-time-to-trek-nepal', 'When is the best time to trek in Nepal?', 'Season Guide', '/img/hero.jpg', 0.67, 5, 'Nepal has four distinct trekking seasons. Here is how to pick the right one for the views, crowds and temperatures you prefer.', '[{"h":"Autumn (Sep–Nov) — the classic","p":"Post-monsoon skies are crystal clear, temperatures are mild and festivals like Dashain and Tihar fill villages with colour. It is the busiest season — book flights and lodges early."},{"h":"Spring (Mar–May) — rhododendrons","p":"Forests burst into red and pink rhododendron bloom. Warmer days, slightly hazier afternoons, and Everest expedition season brings energy to Base Camp."},{"h":"Winter (Dec–Feb) — quiet & crisp","p":"Cold at altitude but often very clear. Lower treks like Poon Hill, Langtang and cultural tours are wonderful and trails are peaceful."},{"h":"Monsoon (Jun–Aug) — go to the rain shadow","p":"Lush and green but cloudy in most regions. This is the perfect time for Upper Mustang and other rain-shadow areas north of the Himalaya."}]'::jsonb, 0),
  ('altitude-sickness-guide', 'Altitude sickness: how to stay safe above 3,000m', 'Safety', '/img/people.jpg', 1.45, 4, 'Acute Mountain Sickness (AMS) can affect anyone regardless of fitness. Our itineraries are designed around proven acclimatisation principles.', '[{"h":"Climb high, sleep low","p":"Above 3,000m we aim to raise sleeping altitude by no more than 300–500m per day, with a rest day every 1,000m."},{"h":"Know the symptoms","p":"Headache, nausea, dizziness, fatigue and poor sleep are early signs. Tell your guide immediately — never ascend with symptoms."},{"h":"Hydrate & go slow","p":"Drink 3–4 litres of water daily, avoid alcohol, and walk at a pace where you can still chat. “Bistarai, bistarai” — slowly, slowly."},{"h":"Our safety net","p":"Guides carry pulse oximeters and first-aid kits, and we coordinate helicopter evacuation through your travel insurance if ever needed."}]'::jsonb, 1),
  ('nepal-trekking-permits', 'Nepal visa & trekking permits explained', 'Travel Essentials', '/img/langtang.jpg', 0.9, 3, 'Most nationalities can get a Nepal tourist visa on arrival. Trekking areas then require one or more permits — we arrange all of them for you.', '[{"h":"Tourist visa","p":"Available on arrival at Kathmandu airport and land borders for 15, 30 or 90 days, or online in advance. Bring a passport valid for 6+ months."},{"h":"National park & conservation permits","p":"Everest requires the Sagarmatha National Park permit and Khumbu Pasang Lhamu municipality fee; Annapurna requires the ACAP permit."},{"h":"Restricted area permits","p":"Manaslu, Upper Mustang and some other regions require special permits and must be trekked with a licensed guide and at least two trekkers."},{"h":"We handle it","p":"Send us a passport copy and photo — Mountain Planet Nepal prepares all permits before you arrive."}]'::jsonb, 2)
on conflict (slug) do update set title = excluded.title, kicker = excluded.kicker, img = excluded.img, ratio = excluded.ratio, minutes = excluded.minutes, intro = excluded.intro, sections = excluded.sections, sort_order = excluded.sort_order;

insert into public.destinations (slug, name, area, img, alt, fact, best, q, story, highlights, sort_order) values
  ('everest', 'Everest', 'Mountains', '/img/ebc.jpg', '5,364 m', 'Base camp of the world’s highest peak, reached through Sherpa villages and Tengboche Monastery.', 'Mar–May, Sep–Nov', 'everest', 'Khumbu is the homeland of the Sherpa people and the gateway to the world’s highest mountain. Trails climb from Lukla past Namche Bazaar and Tengboche Monastery to Everest Base Camp at 5,364 m. Tenzing Norgay and Edmund Hillary first reached the summit in 1953.', array['Namche Bazaar, the Sherpa trading town', 'Tengboche Monastery with its Everest backdrop', 'Kala Patthar viewpoint at 5,545 m'], 0),
  ('annapurna', 'Annapurna', 'Mountains', '/img/annapurna.jpg', '4,130 m', 'Annapurna Base Camp sits inside a ring of giant peaks, with teahouses and hot springs on the way.', 'Mar–May, Oct–Nov', 'annapurna', 'The Annapurna Conservation Area is Nepal’s largest protected area, home to Gurung and Thakali villages, rhododendron forests and Annapurna I at 8,091 m. The sanctuary trail ends in a natural amphitheatre of peaks, watched over by Machapuchare, the sacred “Fishtail” mountain.', array['Hot springs at Jhinu Danda', 'Gurung villages such as Ghandruk', 'Machapuchare, a sacred peak closed to summit attempts'], 1),
  ('poon-hill', 'Poon Hill', 'Mountains', '/img/poonhill.jpg', '3,210 m', 'A short trek known for sunrise over Dhaulagiri and Annapurna.', 'Mar–May, Oct–Nov', 'poon hill', 'Poon Hill above Ghorepani is the easiest way to see the big Himalaya. A pre-dawn climb to 3,210 m shows the sun lighting Dhaulagiri (8,167 m) and the Annapurna range, after days walking through rhododendron forest, Nepal’s national flower.', array['Sunrise over Dhaulagiri and Annapurna', 'Rhododendron forests, best in spring', 'Ghorepani and Ghandruk villages'], 2),
  ('langtang', 'Langtang', 'Mountains', '/img/langtang.jpg', '3,870 m', 'Kyanjin Gompa valley, the closest big trek to Kathmandu.', 'Mar–May, Oct–Nov', 'langtang', 'Langtang is the valley closest to Kathmandu and the home of the Tamang people. Trails rise through bamboo and oak forest to Kyanjin Gompa at about 3,870 m. The valley was badly hit by the 2015 earthquake and has been rebuilt, and visiting supports local families.', array['Kyanjin Gompa monastery and yak cheese', 'Tamang culture and hospitality', 'Optional climb of Kyanjin Ri for wider views'], 3),
  ('gokyo-lakes', 'Gokyo Lakes', 'Mountains', '/img/gokyo.jpg', '5,357 m', 'Turquoise glacial lakes and the view from Gokyo Ri.', 'Mar–May, Sep–Nov', 'gokyo', 'Gokyo sits beside a chain of turquoise glacial lakes next to the Ngozumpa Glacier, the longest glacier in Nepal. Climbing Gokyo Ri at 5,357 m rewards you with views of Everest, Lhotse, Makalu and Cho Oyu.', array['Six main turquoise lakes', 'Gokyo Ri sunrise view', 'The Ngozumpa Glacier'], 4),
  ('manaslu', 'Manaslu', 'Mountains', '/img/manaslu.jpg', '5,106 m', 'Larkya La pass on a permit-only circuit around the eighth-highest peak on Earth.', 'Mar–May, Sep–Nov', 'manaslu', 'Manaslu, at 8,163 m the eighth highest mountain in the world, rises above a remote circuit through the Nubri and Tsum valleys and their Tibetan Buddhist villages. It needs a restricted-area permit and a licensed guide, so the trails stay quiet. The Larkya La pass reaches 5,106 m.', array['Samagaun village under the mountain', 'Mani walls and monasteries', 'Crossing Larkya La pass'], 5),
  ('upper-mustang', 'Upper Mustang', 'Mountains', '/img/mustang.jpg', '3,840 m', 'Lo Manthang, a walled Tibetan-style town. A special permit is required.', 'Apr–Oct', 'mustang', 'Upper Mustang was the walled Kingdom of Lo and opened to foreign visitors only in 1992. Its capital, Lo Manthang, sits at about 3,840 m among red cliffs, sky caves and old Tibetan Buddhist monasteries. It lies in the Himalayan rain shadow, so it stays dry in the monsoon.', array['The walled city of Lo Manthang', 'Cave monasteries and sky caves', 'The Kali Gandaki valley'], 6),
  ('kathmandu', 'Kathmandu', 'Culture', '/img/kathmandu.jpg', '1,400 m', 'Boudhanath, Swayambhunath, Pashupatinath and Durbar Square, all UNESCO World Heritage sites.', 'Oct–Nov, Mar–Apr', 'kathmandu', 'Kathmandu Valley holds seven UNESCO World Heritage monument zones within a few kilometres. Boudhanath is one of the largest stupas in the world, Swayambhunath looks over the city from a hilltop, and Pashupatinath is Nepal’s most sacred Hindu temple, on the Bagmati River.', array['Boudhanath stupa at dusk', 'Swayambhunath, the “Monkey Temple”', 'Patan and Kathmandu Durbar Squares'], 7),
  ('bhaktapur', 'Bhaktapur', 'Culture', '/img/bhaktapur.jpg', '1,400 m', 'A medieval Newar city of brick temples, pottery squares and Nyatapola Temple.', 'Oct–Apr', 'bhaktapur', 'Bhaktapur is a medieval Newar city of brick lanes and carved wooden windows. Nyatapola, a five-storey temple built in 1702, towers over Taumadhi Square, and local potters still shape clay by hand. Try juju dhau, the city’s famous “king of curds”.', array['Nyatapola temple', 'Pottery Square', 'Changu Narayan temple nearby'], 8),
  ('pokhara', 'Pokhara', 'Culture', '/img/pokhara.jpg', '822 m', 'Phewa Lake with the Annapurna range behind it. Base for paragliding and rafting.', 'Oct–Apr', 'pokhara', 'Pokhara wraps around Phewa Lake, with Machapuchare and the Annapurna range reflected in its water. Take a boat to the Tal Barahi temple on the island, climb to the World Peace Pagoda, or watch sunrise from Sarangkot.', array['Phewa Lake and Tal Barahi temple', 'Sunrise from Sarangkot', 'Paragliding and boating'], 9),
  ('lumbini', 'Lumbini', 'Culture', '/img/lumbini.jpg', '150 m', 'The birthplace of the Buddha, a UNESCO site with monasteries built by many countries.', 'Oct–Mar', 'lumbini', 'Lumbini is the birthplace of Siddhartha Gautama, the Buddha, and has been a UNESCO World Heritage site since 1997. The Maya Devi Temple marks the spot, beside an Ashoka pillar from the third century BCE and a zone of monasteries built by Buddhist nations.', array['Maya Devi Temple', 'The Ashoka pillar', 'Monastic Zone of international monasteries'], 10),
  ('chitwan', 'Chitwan', 'Wildlife', '/img/chitwan.jpg', '150 m', 'Jungle safaris for one-horned rhinos and Bengal tigers in a UNESCO-listed national park.', 'Oct–Mar', 'chitwan', 'Chitwan, Nepal’s first national park (1973), is a jungle of grassland and sal forest. Safaris can spot one-horned rhinos, deer, gharial crocodiles and, with luck, Bengal tigers. Nearby Tharu villages share stick dance and local food.', array['Jeep and canoe safaris', 'One-horned rhinoceros', 'Tharu stick dance'], 11)
on conflict (slug) do update set name = excluded.name, area = excluded.area, img = excluded.img, alt = excluded.alt, fact = excluded.fact, best = excluded.best, q = excluded.q, story = excluded.story, highlights = excluded.highlights, sort_order = excluded.sort_order;

-- Sample stays (is_sample = true): placeholders until real partner hotels / homestays are added.
insert into public.stays (slug, kind, name, city, address, images, rating, reviews, max_guests, bedrooms, beds, baths, price_usd_night, star_rating, free_cancellation, breakfast_included, amenities, description, is_sample, sort_order) values
  ('sample-lakeside-hotel-pokhara', 'hotel', 'Lakeside hotel, Pokhara', 'Pokhara', 'Lakeside, Pokhara, Gandaki Province', array['/img/pokhara.jpg', '/img/poonhill.jpg', '/img/annapurna.jpg', '/img/paragliding.jpg'], null, 0, 2, 1, 1, 1, null, null, false, true, array['Lake view', 'Breakfast', 'Wi-Fi', 'Airport pickup', 'Hot shower'], 'A calm base by Phewa Lake, a short walk from the boats and cafés, with the Annapurna range on clear mornings. Ideal before or after a trek.', true, 0),
  ('sample-heritage-hotel-kathmandu', 'hotel', 'Heritage hotel, Kathmandu', 'Kathmandu', 'Thamel, Kathmandu, Bagmati Province', array['/img/kathmandu.jpg', '/img/bhaktapur.jpg', '/img/people.jpg'], null, 0, 3, 1, 2, 1, null, null, false, true, array['Breakfast', 'Wi-Fi', 'Airport pickup', 'Luggage storage', 'Rooftop'], 'Walk to Thamel’s gear shops and Durbar Square. We use this kind of stay for arrival nights and trek briefings.', true, 1),
  ('sample-jungle-lodge-chitwan', 'hotel', 'Jungle lodge, Chitwan', 'Chitwan', 'Sauraha, Chitwan, Bagmati Province', array['/img/chitwan.jpg', '/img/rafting.jpg', '/img/people.jpg'], null, 0, 4, 2, 2, 1, null, null, false, true, array['All meals', 'Safari desk', 'Garden', 'Wi-Fi'], 'Wake up near the edge of Chitwan National Park, with jeep and canoe safaris arranged from the lodge.', true, 2),
  ('sample-gurung-homestay-ghandruk', 'homestay', 'Gurung family homestay, Ghandruk', 'Ghandruk', 'Ghandruk, Kaski, Gandaki Province', array['/img/annapurna.jpg', '/img/people.jpg', '/img/poonhill.jpg'], null, 0, 4, 2, 3, 1, null, null, false, true, array['Home-cooked dal bhat', 'Mountain view', 'Cultural evening', 'Hot shower'], 'Stay with a Gurung family in a stone-roofed village on the Annapurna trails. Meals are cooked at home and shared with the family.', true, 3),
  ('sample-newar-homestay-bhaktapur', 'homestay', 'Newar homestay, Bhaktapur', 'Bhaktapur', 'Old town, Bhaktapur, Bagmati Province', array['/img/bhaktapur.jpg', '/img/kathmandu.jpg'], null, 0, 2, 1, 1, 1, null, null, false, true, array['Breakfast', 'Old-town location', 'Cooking class on request'], 'A brick townhouse in the medieval old town, minutes from Nyatapola temple and Pottery Square.', true, 4),
  ('sample-tamang-homestay-langtang', 'homestay', 'Tamang homestay, Langtang', 'Langtang', 'Tamang Heritage Trail, Rasuwa, Bagmati Province', array['/img/langtang.jpg', '/img/people.jpg', '/img/bridge.jpg'], null, 0, 3, 1, 2, 1, null, null, false, true, array['All meals', 'Mountain view', 'Local guide on request'], 'Family-run rooms in a Tamang village close to Kathmandu. Staying here supports the community rebuilding after 2015.', true, 5)
on conflict (slug) do update set kind = excluded.kind, name = excluded.name, city = excluded.city, address = excluded.address, images = excluded.images, rating = excluded.rating, reviews = excluded.reviews, max_guests = excluded.max_guests, bedrooms = excluded.bedrooms, beds = excluded.beds, baths = excluded.baths, price_usd_night = excluded.price_usd_night, star_rating = excluded.star_rating, free_cancellation = excluded.free_cancellation, breakfast_included = excluded.breakfast_included, amenities = excluded.amenities, description = excluded.description, is_sample = excluded.is_sample, sort_order = excluded.sort_order;

-- ===== migrations/20261125000800_api_grants.sql =====
-- Give the app's roles access to the tables (newer Supabase projects no longer do this
-- automatically). Row Level Security on every table still decides WHICH rows each user
-- can see or change — these grants only make the tables reachable through the API.

grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;

alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated, service_role;

-- Re-apply the profile rule: customers may edit their own profile, never their role.
revoke update on public.profiles from anon, authenticated;
grant update (full_name, country, phone, nationality, currency) on public.profiles to authenticated;

-- ===== migrations/20261125000900_profile_photos.sql =====
-- Profile photos: an avatar_url on profiles and an `avatars` bucket where each user may only
-- write inside their own folder (avatars/<user id>/...). Photos are public so the app can show them.

alter table public.profiles add column if not exists avatar_url text check (char_length(avatar_url) <= 500);
grant update (avatar_url) on public.profiles to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "users upload own avatar" on storage.objects;
create policy "users upload own avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "users read own avatar files" on storage.objects;
create policy "users read own avatar files" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "users delete own avatar" on storage.objects;
create policy "users delete own avatar" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ===== migrations/20261125001000_partners.sql =====
-- Partner onboarding (phase 1): hotels and homestays apply, upload verification documents into a
-- PRIVATE bucket, accept the partner agreement, and staff approve or reject them.
--
--   draft ──submit──▶ submitted ──staff──▶ approved
--     ▲                   │
--     └──── edit ◀── rejected (with reason)
--
-- A partner can edit their own application only while it is draft or rejected, can never change
-- its status, commission or review fields, and can never see another partner's data or documents.

create table if not exists public.partners (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null unique references auth.users (id) on delete cascade,
  kind                text not null check (kind in ('hotel', 'homestay', 'cab', 'trek')),
  status              text not null default 'draft' check (status in ('draft', 'submitted', 'approved', 'rejected', 'suspended')),
  -- business
  business_name       text not null check (char_length(business_name) between 2 and 120),
  owner_name          text check (char_length(owner_name) <= 80),
  email               text check (char_length(email) <= 200),
  phone               text check (char_length(phone) <= 30),
  whatsapp            text check (char_length(whatsapp) <= 30),
  city                text check (char_length(city) <= 80),
  address             text check (char_length(address) <= 300),
  pan_vat             text check (char_length(pan_vat) <= 30),
  rooms_count         int check (rooms_count is null or rooms_count between 1 and 2000),
  about               text check (char_length(about) <= 2000),
  -- payouts
  bank_name           text check (char_length(bank_name) <= 120),
  bank_account_name   text check (char_length(bank_account_name) <= 120),
  bank_account_number text check (char_length(bank_account_number) <= 40),
  bank_branch         text check (char_length(bank_branch) <= 120),
  -- agreement + review (set by functions / staff only)
  commission_pct      numeric(5,2) not null default 10 check (commission_pct between 0 and 50),
  agreement_version   text,
  agreement_accepted_at timestamptz,
  submitted_at        timestamptz,
  reviewed_at         timestamptz,
  reviewed_by         uuid references auth.users (id) on delete set null,
  review_note         text check (char_length(review_note) <= 1000),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists partners_status_idx on public.partners (status, submitted_at desc);
drop trigger if exists partners_touch on public.partners;
create trigger partners_touch before update on public.partners for each row execute function public.touch_updated_at();

create table if not exists public.partner_documents (
  id          uuid primary key default gen_random_uuid(),
  partner_id  uuid not null references public.partners (id) on delete cascade,
  doc_type    text not null check (doc_type in ('owner_id', 'pan_vat', 'company_registration', 'tourism_license', 'homestay_registration', 'bank_proof', 'property_photo', 'other')),
  path        text not null,             -- partner-docs/<owner id>/<file>
  file_name   text check (char_length(file_name) <= 200),
  mime        text check (char_length(mime) <= 80),
  created_at  timestamptz not null default now()
);
create index if not exists partner_documents_partner_idx on public.partner_documents (partner_id, doc_type);

alter table public.partners enable row level security;
alter table public.partner_documents enable row level security;

-- Grants (newer projects don't add them automatically). Partners may only write business fields.
grant select, insert, delete on public.partners to authenticated;
revoke update on public.partners from anon, authenticated;
grant update (kind, business_name, owner_name, email, phone, whatsapp, city, address, pan_vat, rooms_count, about,
              bank_name, bank_account_name, bank_account_number, bank_branch) on public.partners to authenticated;
grant select, insert, delete on public.partner_documents to authenticated;
grant all on public.partners, public.partner_documents to service_role;

-- partners: owner reads own; staff read all
drop policy if exists "partner reads own" on public.partners;
create policy "partner reads own" on public.partners for select to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_admin()));
-- owner creates their (single) application as a draft
drop policy if exists "partner creates draft" on public.partners;
create policy "partner creates draft" on public.partners for insert to authenticated
  with check (owner_id = (select auth.uid()) and status = 'draft' and commission_pct = 10 and agreement_accepted_at is null and reviewed_at is null);
-- owner edits only while draft / rejected (column grants stop status & review changes)
drop policy if exists "partner edits draft" on public.partners;
create policy "partner edits draft" on public.partners for update to authenticated
  using (owner_id = (select auth.uid()) and status in ('draft', 'rejected'))
  with check (owner_id = (select auth.uid()) and status in ('draft', 'rejected'));
-- staff may correct business details; status / commission / review changes go through review_partner()
drop policy if exists "staff manage partners" on public.partners;
create policy "staff manage partners" on public.partners for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- documents: owner manages own while draft/rejected; staff read all
drop policy if exists "partner reads own docs" on public.partner_documents;
create policy "partner reads own docs" on public.partner_documents for select to authenticated
  using ((select public.is_admin()) or exists (select 1 from public.partners p where p.id = partner_id and p.owner_id = (select auth.uid())));
drop policy if exists "partner adds docs" on public.partner_documents;
create policy "partner adds docs" on public.partner_documents for insert to authenticated
  with check (exists (select 1 from public.partners p where p.id = partner_id and p.owner_id = (select auth.uid()) and p.status in ('draft', 'rejected'))
              and split_part(path, '/', 1) = (select auth.uid())::text);
drop policy if exists "partner removes docs" on public.partner_documents;
create policy "partner removes docs" on public.partner_documents for delete to authenticated
  using (exists (select 1 from public.partners p where p.id = partner_id and p.owner_id = (select auth.uid()) and p.status in ('draft', 'rejected')));

-- Submit: checks the required pieces, records the agreement, moves to 'submitted'.
create or replace function public.submit_partner_application(agreement text) returns text
language plpgsql security definer set search_path = '' as $$
declare p public.partners;
begin
  select * into p from public.partners where owner_id = (select auth.uid());
  if p.id is null then raise exception 'Please fill in your business details first.'; end if;
  if p.status not in ('draft', 'rejected') then raise exception 'This application has already been sent.'; end if;
  if coalesce(p.phone, '') = '' or coalesce(p.city, '') = '' or coalesce(p.address, '') = '' then
    raise exception 'Please add your phone number, city and address.'; end if;
  if coalesce(p.bank_account_number, '') = '' or coalesce(p.bank_name, '') = '' or coalesce(p.bank_account_name, '') = '' then
    raise exception 'Please add your bank details so we can pay you.'; end if;
  if not exists (select 1 from public.partner_documents where partner_id = p.id and doc_type = 'owner_id') then
    raise exception 'Please upload the owner''s citizenship or passport.'; end if;
  if not exists (select 1 from public.partner_documents where partner_id = p.id and doc_type = 'pan_vat') then
    raise exception 'Please upload your PAN / VAT certificate.'; end if;
  if p.kind = 'hotel' and not exists (select 1 from public.partner_documents where partner_id = p.id and doc_type in ('company_registration', 'tourism_license')) then
    raise exception 'Please upload your company registration or tourism licence.'; end if;
  if p.kind = 'homestay' and not exists (select 1 from public.partner_documents where partner_id = p.id and doc_type = 'homestay_registration') then
    raise exception 'Please upload your homestay registration.'; end if;
  if not exists (select 1 from public.partner_documents where partner_id = p.id and doc_type = 'property_photo') then
    raise exception 'Please add at least one photo of your property.'; end if;
  update public.partners
     set status = 'submitted', submitted_at = now(), agreement_version = left(agreement, 40), agreement_accepted_at = now(), review_note = null
   where id = p.id;
  return 'submitted';
end $$;
revoke all on function public.submit_partner_application(text) from public, anon;
grant execute on function public.submit_partner_application(text) to authenticated;

-- Staff decision. Rejections need a reason the partner will see.
create or replace function public.review_partner(partner_id uuid, decision text, note text default null) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not (select public.is_admin()) then raise exception 'Staff only.'; end if;
  if decision not in ('approved', 'rejected', 'suspended') then raise exception 'Unknown decision.'; end if;
  if decision = 'rejected' and coalesce(trim(note), '') = '' then raise exception 'Please give a reason so the partner can fix it.'; end if;
  update public.partners set status = decision, reviewed_at = now(), reviewed_by = (select auth.uid()), review_note = nullif(trim(note), '')
   where id = partner_id;
  if not found then raise exception 'Partner not found.'; end if;
  return decision;
end $$;
revoke all on function public.review_partner(uuid, text, text) from public, anon;
grant execute on function public.review_partner(uuid, text, text) to authenticated;

-- Private bucket for verification documents (never public; staff open them with signed links).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('partner-docs', 'partner-docs', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "partners upload own docs" on storage.objects;
create policy "partners upload own docs" on storage.objects for insert to authenticated
  with check (bucket_id = 'partner-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "partners read own docs, staff read all" on storage.objects;
create policy "partners read own docs, staff read all" on storage.objects for select to authenticated
  using (bucket_id = 'partner-docs' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));
drop policy if exists "partners delete own docs" on storage.objects;
create policy "partners delete own docs" on storage.objects for delete to authenticated
  using (bucket_id = 'partner-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ===== migrations/20261125001100_partner_listings.sql =====
-- Partner listings (phase 2): an approved partner creates their hotel / homestay as a `stays` row,
-- adds room types with NPR prices and photos, and sends it for review. Staff approve → it is live.
--
--   draft ──submit──▶ pending ──staff──▶ live ⇄ paused (partner)
--     ▲                  │
--     └──── edit ◀── rejected (with note)
--
-- Existing rows (our samples / own listings) have no partner and keep showing as before.

-- ---------- stays: partner fields ----------
alter table public.stays add column if not exists partner_id uuid references public.partners (id) on delete cascade;
alter table public.stays add column if not exists status text not null default 'live' check (status in ('draft', 'pending', 'live', 'rejected', 'paused'));
alter table public.stays add column if not exists review_note text check (char_length(review_note) <= 1000);
alter table public.stays add column if not exists submitted_at timestamptz;
alter table public.stays add column if not exists reviewed_at timestamptz;
alter table public.stays add column if not exists check_in_time text check (check_in_time is null or check_in_time ~ '^\d{2}:\d{2}$');
alter table public.stays add column if not exists check_out_time text check (check_out_time is null or check_out_time ~ '^\d{2}:\d{2}$');
alter table public.stays add column if not exists house_rules text check (char_length(house_rules) <= 2000);
alter table public.stays add column if not exists price_from_npr int check (price_from_npr is null or price_from_npr >= 0);
create index if not exists stays_partner_idx on public.stays (partner_id);
create index if not exists stays_status_idx on public.stays (status, submitted_at desc);

-- One listing per partner for now (a partner = one property).
create unique index if not exists stays_one_per_partner on public.stays (partner_id) where partner_id is not null;

-- ---------- rooms ----------
create table if not exists public.stay_rooms (
  id                 uuid primary key default gen_random_uuid(),
  stay_slug          text not null references public.stays (slug) on delete cascade on update cascade,
  name               text not null check (char_length(name) between 2 and 80),     -- e.g. "Deluxe lake-view double"
  description        text check (char_length(description) <= 1000),
  max_guests         int not null default 2 check (max_guests between 1 and 20),
  beds               text check (char_length(beds) <= 80),                            -- e.g. "1 double bed"
  units              int not null default 1 check (units between 1 and 500),         -- how many rooms of this type
  price_npr          int not null check (price_npr between 100 and 10000000),        -- per room per night
  breakfast_included boolean not null default false,
  amenities          text[] not null default '{}',
  images             text[] not null default '{}',
  sort_order         int not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index if not exists stay_rooms_stay_idx on public.stay_rooms (stay_slug, sort_order);
drop trigger if exists stay_rooms_touch on public.stay_rooms;
create trigger stay_rooms_touch before update on public.stay_rooms for each row execute function public.touch_updated_at();

-- Keep the listing's "from" price and guest capacity in step with its rooms.
create or replace function public.sync_stay_from_rooms() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s text := coalesce(new.stay_slug, old.stay_slug);
begin
  update public.stays st
     set price_from_npr = (select min(price_npr) from public.stay_rooms r where r.stay_slug = s),
         max_guests     = greatest(1, coalesce((select max(max_guests) from public.stay_rooms r where r.stay_slug = s), st.max_guests)),
         breakfast_included = coalesce((select bool_or(breakfast_included) from public.stay_rooms r where r.stay_slug = s), st.breakfast_included)
   where st.slug = s and st.partner_id is not null;
  return null;
end $$;
drop trigger if exists stay_rooms_sync on public.stay_rooms;
create trigger stay_rooms_sync after insert or update or delete on public.stay_rooms for each row execute function public.sync_stay_from_rooms();

-- ---------- who owns what ----------
create or replace function public.owns_stay(stay text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.stays s join public.partners p on p.id = s.partner_id
     where s.slug = stay and p.owner_id = (select auth.uid()) and p.status = 'approved'
  );
$$;
revoke all on function public.owns_stay(text) from public;
grant execute on function public.owns_stay(text) to authenticated;

-- ---------- stays policies ----------
alter table public.stay_rooms enable row level security;

-- Public: our own stays as before, partner stays only when live.
drop policy if exists "read published stays" on public.stays;
create policy "read published stays" on public.stays for select to anon, authenticated
  using (published and (partner_id is null or status = 'live'));
drop policy if exists "partner reads own stay" on public.stays;
create policy "partner reads own stay" on public.stays for select to authenticated
  using (partner_id in (select id from public.partners where owner_id = (select auth.uid())) or (select public.is_admin()));

-- An approved partner creates one draft listing for their own partner record.
drop policy if exists "partner creates listing" on public.stays;
create policy "partner creates listing" on public.stays for insert to authenticated
  with check (
    partner_id in (select id from public.partners where owner_id = (select auth.uid()) and status = 'approved')
    and status = 'draft' and is_sample = false and rating is null and reviews = 0
  );
-- Partners edit their listing's content (columns limited below); status changes go through functions.
drop policy if exists "partner edits listing" on public.stays;
create policy "partner edits listing" on public.stays for update to authenticated
  using ((select public.owns_stay(slug))) with check ((select public.owns_stay(slug)));
drop policy if exists "staff manage stays" on public.stays;
create policy "staff manage stays" on public.stays for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

revoke insert, update, delete on public.stays from anon, authenticated;
grant insert (slug, partner_id, kind, name, city, address, lat, lng, images, description, amenities, star_rating, free_cancellation,
              breakfast_included, check_in_time, check_out_time, house_rules, bedrooms, beds, baths, max_guests, status, published, is_sample)
  on public.stays to authenticated;
grant update (name, city, address, lat, lng, images, description, amenities, star_rating, free_cancellation,
              check_in_time, check_out_time, house_rules, bedrooms, beds, baths)
  on public.stays to authenticated;

-- ---------- rooms policies ----------
grant select on public.stay_rooms to anon, authenticated;
grant insert, update, delete on public.stay_rooms to authenticated;
grant all on public.stay_rooms to service_role;

drop policy if exists "read rooms of visible stays" on public.stay_rooms;
create policy "read rooms of visible stays" on public.stay_rooms for select to anon, authenticated
  using (exists (select 1 from public.stays s where s.slug = stay_slug));   -- stays RLS decides visibility
drop policy if exists "partner manages own rooms" on public.stay_rooms;
create policy "partner manages own rooms" on public.stay_rooms for all to authenticated
  using ((select public.owns_stay(stay_slug))) with check ((select public.owns_stay(stay_slug)));
drop policy if exists "staff manage rooms" on public.stay_rooms;
create policy "staff manage rooms" on public.stay_rooms for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- status changes ----------
create or replace function public.submit_listing(stay text) returns text
language plpgsql security definer set search_path = '' as $$
declare s public.stays;
begin
  if not (select public.owns_stay(stay)) then raise exception 'This listing is not yours.'; end if;
  select * into s from public.stays where slug = stay;
  if s.status not in ('draft', 'rejected') then raise exception 'This listing has already been sent.'; end if;
  if coalesce(array_length(s.images, 1), 0) < 3 then raise exception 'Please add at least 3 photos of your property.'; end if;
  if char_length(coalesce(s.description, '')) < 40 then raise exception 'Please describe your property in a few sentences (at least 40 characters).'; end if;
  if not exists (select 1 from public.stay_rooms where stay_slug = stay) then raise exception 'Please add at least one room with its price.'; end if;
  update public.stays set status = 'pending', submitted_at = now(), review_note = null where slug = stay;
  return 'pending';
end $$;
revoke all on function public.submit_listing(text) from public, anon;
grant execute on function public.submit_listing(text) to authenticated;

-- Partner pauses / resumes a live listing (e.g. closed for the season).
create or replace function public.set_listing_paused(stay text, paused boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare st text;
begin
  if not (select public.owns_stay(stay)) then raise exception 'This listing is not yours.'; end if;
  update public.stays set status = case when paused then 'paused' else 'live' end
   where slug = stay and status = case when paused then 'live' else 'paused' end
  returning status into st;
  if st is null then raise exception 'Only a live listing can be paused, and only a paused one resumed.'; end if;
  return st;
end $$;
revoke all on function public.set_listing_paused(text, boolean) from public, anon;
grant execute on function public.set_listing_paused(text, boolean) to authenticated;

create or replace function public.review_listing(stay text, decision text, note text default null) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not (select public.is_admin()) then raise exception 'Staff only.'; end if;
  if decision not in ('live', 'rejected', 'paused') then raise exception 'Unknown decision.'; end if;
  if decision = 'rejected' and coalesce(trim(note), '') = '' then raise exception 'Please tell the partner what to change.'; end if;
  update public.stays set status = decision, published = true, reviewed_at = now(), review_note = nullif(trim(note), '')
   where slug = stay and partner_id is not null;
  if not found then raise exception 'Listing not found.'; end if;
  return decision;
end $$;
revoke all on function public.review_listing(text, text, text) from public, anon;
grant execute on function public.review_listing(text, text, text) to authenticated;

-- ---------- listing photos (public, but only the owner writes into their folder) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "partners upload listing photos" on storage.objects;
create policy "partners upload listing photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text
              and exists (select 1 from public.partners where owner_id = (select auth.uid()) and status = 'approved'));
drop policy if exists "partners read own listing photos" on storage.objects;
create policy "partners read own listing photos" on storage.objects for select to authenticated
  using (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "partners delete own listing photos" on storage.objects;
create policy "partners delete own listing photos" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ===== migrations/20261127001200_partner_bookings.sql =====
-- Partner bookings (phase 3): room calendar (closed days, special prices), live server-side
-- price + availability, booking requests routed to the partner (accept / decline within 2 hours),
-- and the guest's choice of paying in the app or at the property. Commission = partner's %.
--
--  traveller: request_stay_booking ──▶ status 'requested', partner_status 'pending' (2h deadline)
--  partner:   partner_respond(accept) ──▶ pay at property: 'confirmed' · pay in app: 'accepted' (awaiting payment)
--             partner_respond(decline, note) ──▶ 'cancelled' (+ note shown to the traveller)
--  traveller: cancel_booking (existing) frees the rooms again.
-- Prices are always computed here — never sent by the phone.

-- ---------- bookings: partner fields ----------
alter table public.bookings add column if not exists partner_id uuid references public.partners (id) on delete set null;
alter table public.bookings add column if not exists room_id uuid references public.stay_rooms (id) on delete set null;
alter table public.bookings add column if not exists rooms_count int not null default 1 check (rooms_count between 1 and 50);
alter table public.bookings add column if not exists nights int check (nights is null or nights between 1 and 60);
alter table public.bookings add column if not exists total_npr int check (total_npr is null or total_npr >= 0);
alter table public.bookings add column if not exists commission_npr int check (commission_npr is null or commission_npr >= 0);
alter table public.bookings add column if not exists pay_at_property boolean not null default false;
alter table public.bookings add column if not exists partner_status text check (partner_status in ('pending', 'accepted', 'declined'));
alter table public.bookings add column if not exists partner_deadline timestamptz;
alter table public.bookings add column if not exists partner_responded_at timestamptz;
alter table public.bookings add column if not exists partner_note text check (char_length(partner_note) <= 500);
create index if not exists bookings_partner_idx on public.bookings (partner_id, start_date);
create index if not exists bookings_room_dates_idx on public.bookings (room_id, start_date, end_date);

-- ---------- room calendar (only days that differ from the room's normal price / units) ----------
create table if not exists public.room_calendar (
  room_id   uuid not null references public.stay_rooms (id) on delete cascade,
  day       date not null,
  price_npr int check (price_npr is null or price_npr between 100 and 10000000),   -- special price, null = normal price
  closed    boolean not null default false,                                         -- no rooms of this type that night
  primary key (room_id, day)
);
alter table public.room_calendar enable row level security;
grant select on public.room_calendar to anon, authenticated;
grant all on public.room_calendar to service_role;
drop policy if exists "read calendar of visible rooms" on public.room_calendar;
create policy "read calendar of visible rooms" on public.room_calendar for select to anon, authenticated
  using (exists (select 1 from public.stay_rooms r where r.id = room_id));   -- stay_rooms / stays RLS decide

-- Owner of a room (approved partner whose listing it is).
create or replace function public.owns_room(room uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.stay_rooms r where r.id = room and (select public.owns_stay(r.stay_slug)));
$$;
revoke all on function public.owns_room(uuid) from public;
grant execute on function public.owns_room(uuid) to authenticated;

-- Per-night view of a room: effective price, closed, how many already booked, how many it has.
create or replace function public.room_nights(room uuid, check_in date, check_out date)
returns table (day date, price_npr int, closed boolean, booked int, units int)
language sql stable security definer set search_path = '' as $$
  select d::date,
         coalesce(c.price_npr, r.price_npr),
         coalesce(c.closed, false),
         coalesce((select sum(b.rooms_count)::int from public.bookings b
                    where b.room_id = r.id and b.status <> 'cancelled' and b.partner_status is distinct from 'declined'
                      and b.start_date <= d::date and b.end_date > d::date), 0),
         r.units
    from public.stay_rooms r
    cross join generate_series(check_in, check_out - 1, interval '1 day') d
    left join public.room_calendar c on c.room_id = r.id and c.day = d::date
   where r.id = room;
$$;
revoke all on function public.room_nights(uuid, date, date) from public, anon, authenticated;

-- Live quote for travellers: is it free, and what does it cost (server-side price)?
create or replace function public.quote_stay(room uuid, check_in date, check_out date, rooms int default 1)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r record; n int; total int := 0; bad int := 0; nightly jsonb := '[]'::jsonb; x record;
begin
  select sr.*, s.status as stay_status, s.published, s.partner_id into r
    from public.stay_rooms sr join public.stays s on s.slug = sr.stay_slug where sr.id = room;
  if r.id is null or r.partner_id is null or r.stay_status <> 'live' or not r.published then
    return jsonb_build_object('available', false, 'reason', 'This room isn''t available to book right now.');
  end if;
  if check_in is null or check_out is null or check_out <= check_in then
    return jsonb_build_object('available', false, 'reason', 'Please choose check-in and check-out dates.');
  end if;
  if check_in < current_date then return jsonb_build_object('available', false, 'reason', 'Check-in can''t be in the past.'); end if;
  n := check_out - check_in;
  if n > 30 then return jsonb_build_object('available', false, 'reason', 'For stays longer than 30 nights, please contact us.'); end if;
  if rooms < 1 or rooms > r.units then
    return jsonb_build_object('available', false, 'reason', format('This property has %s of this room type.', r.units));
  end if;
  for x in select * from public.room_nights(room, check_in, check_out) loop
    total := total + x.price_npr * rooms;
    nightly := nightly || jsonb_build_object('day', x.day, 'price_npr', x.price_npr);
    if x.closed or x.booked + rooms > x.units then bad := bad + 1; end if;
  end loop;
  if bad > 0 then
    return jsonb_build_object('available', false, 'nights', n, 'reason',
      case when bad = n then 'Fully booked for these dates. Try other dates or another room.'
           else format('Not available on %s of your %s nights. Try other dates or another room.', bad, n) end);
  end if;
  return jsonb_build_object('available', true, 'nights', n, 'rooms', rooms, 'total_npr', total, 'nightly', nightly);
end $$;
revoke all on function public.quote_stay(uuid, date, date, int) from public;
grant execute on function public.quote_stay(uuid, date, date, int) to anon, authenticated;

-- Traveller sends a booking request for a partner room (must be signed in).
create or replace function public.request_stay_booking(
  room uuid, check_in date, check_out date, rooms int, guests int, pay_at_property boolean,
  guest_name text, guest_email text, guest_phone text default null, notes text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); r record; q jsonb; pct numeric; ref text; new_id uuid;
begin
  if uid is null then raise exception 'Please sign in to book.'; end if;
  -- serialise bookings for this room so two people can't take the last room at once
  select sr.*, s.slug as s_slug, s.kind as s_kind, s.city as s_city, s.name as s_name, s.partner_id as s_partner
    into r from public.stay_rooms sr join public.stays s on s.slug = sr.stay_slug where sr.id = room for update of sr;
  if r.id is null then raise exception 'This room isn''t available to book right now.'; end if;
  if guests < 1 or guests > r.max_guests * rooms then
    raise exception 'This room fits up to % guests per room. Add a room or choose a bigger room.', r.max_guests;
  end if;
  q := public.quote_stay(room, check_in, check_out, rooms);
  if not (q->>'available')::boolean then raise exception '%', q->>'reason'; end if;
  select commission_pct into pct from public.partners where id = r.s_partner;
  ref := 'MP-' || upper(left(r.s_kind, 1)) || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
  insert into public.bookings (reference, user_id, kind, name, email, phone, start_date, end_date, location, guests,
                               details, notes, stay_slug, room_id, partner_id, rooms_count, nights, total_npr, commission_npr,
                               pay_at_property, partner_status, partner_deadline, status)
  values (ref, uid, r.s_kind, left(trim(guest_name), 80), lower(trim(guest_email)), nullif(trim(coalesce(guest_phone, '')), ''),
          check_in, check_out, r.s_city, guests,
          jsonb_build_object('stay', r.s_name, 'room', r.name, 'rooms', rooms, 'nights', (q->>'nights')::int,
                             'payment', case when pay_at_property then 'Pay at property' else 'Pay in app' end),
          nullif(left(trim(coalesce(notes, '')), 2000), ''), r.s_slug, room, r.s_partner, rooms, (q->>'nights')::int,
          (q->>'total_npr')::int, round((q->>'total_npr')::int * coalesce(pct, 10) / 100.0)::int,
          coalesce(pay_at_property, false), 'pending', now() + interval '2 hours', 'requested')
  returning id into new_id;
  return jsonb_build_object('id', new_id, 'reference', ref, 'total_npr', (q->>'total_npr')::int, 'nights', (q->>'nights')::int);
end $$;
revoke all on function public.request_stay_booking(uuid, date, date, int, int, boolean, text, text, text, text) from public, anon;
grant execute on function public.request_stay_booking(uuid, date, date, int, int, boolean, text, text, text, text) to authenticated;

-- Partner's own bookings. Guest phone / email only after the partner has accepted.
create or replace function public.partner_bookings()
returns table (id uuid, reference text, status text, partner_status text, partner_deadline timestamptz, created_at timestamptz,
               start_date date, end_date date, nights int, rooms_count int, guests int, room_name text,
               total_npr int, commission_npr int, pay_at_property boolean, guest_name text, guest_email text, guest_phone text,
               notes text, partner_note text)
language sql stable security definer set search_path = '' as $$
  select b.id, b.reference, b.status, b.partner_status, b.partner_deadline, b.created_at, b.start_date, b.end_date, b.nights,
         b.rooms_count, b.guests, coalesce(r.name, b.details->>'room'), b.total_npr, b.commission_npr, b.pay_at_property, b.name,
         case when b.partner_status = 'accepted' then b.email end,
         case when b.partner_status = 'accepted' then b.phone end,
         b.notes, b.partner_note
    from public.bookings b
    join public.partners p on p.id = b.partner_id
    left join public.stay_rooms r on r.id = b.room_id
   where p.owner_id = (select auth.uid()) and p.status = 'approved'
   order by (b.partner_status = 'pending') desc, b.start_date;
$$;
revoke all on function public.partner_bookings() from public, anon;
grant execute on function public.partner_bookings() to authenticated;

create or replace function public.partner_respond(booking uuid, accept boolean, note text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare b record; st text;
begin
  select bk.* into b from public.bookings bk join public.partners p on p.id = bk.partner_id
   where bk.id = booking and p.owner_id = (select auth.uid()) and p.status = 'approved' for update of bk;
  if b.id is null then raise exception 'Booking not found.'; end if;
  if b.partner_status <> 'pending' or b.status <> 'requested' then raise exception 'This booking has already been answered or cancelled.'; end if;
  if not accept and coalesce(trim(note), '') = '' then raise exception 'Please tell the guest why, e.g. “Fully booked that night”.'; end if;
  st := case when not accept then 'cancelled' when b.pay_at_property then 'confirmed' else 'accepted' end;
  update public.bookings
     set partner_status = case when accept then 'accepted' else 'declined' end,
         partner_responded_at = now(), partner_note = nullif(left(trim(coalesce(note, '')), 500), ''), status = st,
         team_note = case when accept then team_note else 'The property couldn’t accept this booking: ' || left(trim(note), 400) end
   where id = b.id;
  return st;
end $$;
revoke all on function public.partner_respond(uuid, boolean, text) from public, anon;
grant execute on function public.partner_respond(uuid, boolean, text) to authenticated;

-- Partner's calendar for one room: every day in the range with price, closed and bookings.
create or replace function public.room_calendar_view(room uuid, from_day date, to_day date)
returns table (day date, price_npr int, closed boolean, booked int, units int, special boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (select public.owns_room(room)) and not (select public.is_admin()) then raise exception 'Not your room.'; end if;
  if to_day - from_day > 400 then raise exception 'Range too long.'; end if;
  return query
    select n.day, n.price_npr, n.closed, n.booked, n.units,
           exists (select 1 from public.room_calendar c where c.room_id = room and c.day = n.day and c.price_npr is not null)
      from public.room_nights(room, from_day, to_day + 1) n;
end $$;
revoke all on function public.room_calendar_view(uuid, date, date) from public, anon;
grant execute on function public.room_calendar_view(uuid, date, date) to authenticated;

-- Partner changes days: open / close, set a special price, or go back to the normal price.
drop function if exists public.set_room_days(uuid, date[], boolean, int, boolean);
create or replace function public.set_room_days(room uuid, days date[], set_closed boolean default null, set_price int default null, reset_price boolean default false)
returns int
language plpgsql security definer set search_path = '' as $$
declare d date; n int := 0;
begin
  if not (select public.owns_room(room)) then raise exception 'Not your room.'; end if;
  if array_length(days, 1) is null or array_length(days, 1) > 400 then raise exception 'Choose between 1 and 400 days.'; end if;
  if set_price is not null and (set_price < 100 or set_price > 10000000) then raise exception 'Price must be at least Rs 100.'; end if;
  foreach d in array days loop
    if d < current_date then continue; end if;
    insert into public.room_calendar as c (room_id, day, price_npr, closed)
    values (room, d, case when reset_price then null else set_price end, coalesce(set_closed, false))
    on conflict (room_id, day) do update
      set price_npr = case when reset_price then null when set_price is not null then set_price else c.price_npr end,
          closed    = coalesce(set_closed, c.closed);
    n := n + 1;
  end loop;
  delete from public.room_calendar rc where rc.room_id = room and rc.price_npr is null and rc.closed = false;  -- tidy: back to normal
  return n;
end $$;
revoke all on function public.set_room_days(uuid, date[], boolean, int, boolean) from public, anon;
grant execute on function public.set_room_days(uuid, date[], boolean, int, boolean) to authenticated;

-- ===== 20261201001300_partner_withdraw.sql =====
-- Partners can cancel (withdraw) their own application before it is approved, then start a new one.
-- Deletes the application row; its document rows go with it (on delete cascade). The website / app
-- removes the uploaded files from the private partner-docs bucket (owners may delete their own folder).
create or replace function public.withdraw_partner_application() returns text
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  delete from public.partners
   where owner_id = (select auth.uid()) and status in ('draft', 'submitted', 'rejected');
  get diagnostics n = row_count;
  if n = 0 then raise exception 'There is no application to cancel. Approved partners: please contact our team.'; end if;
  return 'withdrawn';
end $$;
revoke all on function public.withdraw_partner_application() from public, anon;
grant execute on function public.withdraw_partner_application() to authenticated;

-- ===== 20261212001400_real_tours.sql =====
-- The company's real packages (from mountainplanetnepal.com), matching frontend/src/data/realTours.ts.
-- Needed so reviews and enquiries can point at these tours. Older sample tours are hidden, not deleted.

alter table public.tours drop constraint if exists tours_category_check;
alter table public.tours add constraint tours_category_check
  check (category in ('Trekking', 'Peak Climbing', 'Culture', 'Wildlife', 'Adventure', 'Heli Tours', 'Pilgrimage'));

insert into public.tours (slug, title, region, category, days, price_usd, difficulty, max_alt_m, season, img, ratio, rating, reviews, group_size, tags, summary, highlights, itinerary, includes, sort_order, published) values
  ('everest-base-camp-trek', 'Everest Base Camp Trek', 'Everest (Khumbu)', 'Trekking', 16, 0, 'Challenging', 5545, 'Mar–May · Sep–Nov', '/img/ebc.jpg', 1.4, 0, 0, 'Private or small group', array['everest', 'khumbu', 'sherpa', 'kala patthar', 'namche', 'lukla', 'tengboche', 'base camp'], 'The Everest Base Camp Trek is the ultimate Himalayan adventure, offering breathtaking views of the world’s highest peaks, glaciers, and Khumbu valleys. This 16-day journey combines thrilling trekking, cultural immersion in Sherpa villages, and visits to iconic monasteries such as Tengboche. The trek culminates with a sunrise ascent to Kala Patthar (5,545 m) for panoramic views of Mount Everest (8,848 m), Lhotse, Nuptse, and the surrounding Himalayan giants.', array['Flight to Lukla from Ramechhap', 'Namche Bazaar and Tengboche Monastery', 'Sunrise on Kala Patthar (5,545 m) facing Everest', 'Stand at Everest Base Camp', 'Patan, Swayambhunath, Bhaktapur and Boudhanath in Kathmandu'], '[{"day": "Day 1", "title": "Arrival in Kathmandu"}, {"day": "Day 2", "title": "Kathmandu → Ramechhap"}, {"day": "Day 3", "title": "Flight to Lukla → Trek to Phakding (2,610 m, 4 hrs)"}, {"day": "Day 4", "title": "Phakding → Namche Bazaar (3,440 m, 4 hrs)"}, {"day": "Day 5", "title": "Namche Bazaar → Tengboche (3,867 m, 5 hrs)"}, {"day": "Day 6", "title": "Tengboche"}, {"day": "Day 7", "title": "Tengboche → Dingboche (4,530 m, 5 hrs)"}, {"day": "Day 8", "title": "Dingboche → Lobuche (4,930 m, 5 hrs)"}, {"day": "Day 9", "title": "Lobuche → Gorak Shep (5,164 m, 3 hrs)"}, {"day": "Day 10", "title": "Kala Patthar (5,545 m) & Everest Base Camp"}, {"day": "Day 11", "title": "Lobuche → Tengboche (6 hrs)"}, {"day": "Day 12", "title": "Tengboche → Namche Bazaar (5 hrs)"}, {"day": "Day 13", "title": "Namche Bazaar → Lukla (5 hrs)"}, {"day": "Day 14", "title": "Flight Lukla → Ramechhap → Kathmandu"}, {"day": "Day 15", "title": "Kathmandu Sightseeing"}, {"day": "Day 16", "title": "Departure"}]'::jsonb, array['All excursions with an English- or Russian-speaking guide in Kathmandu and during the trek', 'Flights Ramechhap-Lukla-Ramechhap and airport taxes', 'Services of 1 porter per person on the trek (1 porter carries no more than 15 kg)', 'Transfers in Kathmandu by air-conditioned vehicle according to the program', 'Transfer Kathmandu-Ramechhap-Kathmandu by jeep', 'Accommodation in Kathmandu hotel with breakfast (double rooms)', 'Accommodation on the trek in mountain lodges with breakfast (double rooms)', 'Breakfasts are included in Kathmandu and during the trek', 'All excursions according to the program, all entrance fees', 'Permit for entry to the Sagarmatha area, TIMS card', 'Bottled mineral water in the vehicle in Kathmandu'], 0, true),
  ('annapurna-circuit-trek', 'Annapurna Circuit Trek', 'Annapurna', 'Trekking', 13, 0, 'Challenging', 5416, 'Mar–May · Oct–Nov', '/img/mp/annapurna-circuit.jpg', 0.8, 0, 0, 'Private or small group', array['annapurna', 'thorong la', 'manang', 'muktinath', 'jomsom', 'circuit', 'pass'], 'The Annapurna Circuit Trek is one of the world’s most famous trekking routes, offering a spectacular combination of Himalayan vistas, cultural diversity and spiritual experiences. You drive to Dharapani, walk up through Chame, Pisang and Manang, cross the Thorong La to Muktinath and fly out from Jomsom to Pokhara.', array['Cross the Thorong La pass (5,416 m)', 'Acclimatisation day in Manang', 'Muktinath, sacred to Hindus and Buddhists', 'Fly Jomsom → Pokhara past Dhaulagiri and Annapurna'], '[{"day": "Day 1", "title": "Arrival in Kathmandu"}, {"day": "Day 2", "title": "Kathmandu → Besisahar → Dharapani"}, {"day": "Day 3", "title": "Dharapani → Chame"}, {"day": "Day 4", "title": "Chame → Pisang"}, {"day": "Day 5", "title": "Pisang → Manang"}, {"day": "Day 6", "title": "Acclimatization in Manang"}, {"day": "Day 7", "title": "Manang → Yak Kharka"}, {"day": "Day 8", "title": "Yak Kharka → Thorong Phedi High Camp"}, {"day": "Day 9", "title": "Thorong Phedi → Thorong La Pass → Muktinath"}, {"day": "Day 10", "title": "Muktinath → Jomsom"}, {"day": "Day 11", "title": "Jomsom → Pokhara (Flight 20 min)"}, {"day": "Day 12", "title": "Pokhara → Kathmandu (Flight 25 min)"}, {"day": "Day 13", "title": "Departure"}]'::jsonb, array['Transfers in an air-conditioned vehicle within the city; local jeep from Besisahar to Chame', 'Domestic flight tickets: Jomsom – Pokhara, Pokhara – Kathmandu', 'English- or Russian-speaking guide throughout the entire route', 'Porter service during the trek (1 porter carries a total of no more than 15 kg)', 'All transfers as per the itinerary', 'Accommodation in cities (Kathmandu, Pokhara) in 3*/4*/5* hotels (twin-sharing rooms)', 'Accommodation during the trek in mountain lodges/teahouses (twin-sharing rooms)', 'Breakfasts are included in Kathmandu, Pokhara, and during the trek', '1-hour boat ride on Phewa Lake', 'Sightseeing as per the program, with all entrance fees included', 'Trekking permits (ACAP – Annapurna Conservation Area Permit) and TIMS card (Trekkers’ Information Management System)'], 1, true),
  ('ghorepani-poon-hill-trek', 'Ghorepani Poon Hill Trek', 'Annapurna', 'Trekking', 10, 0, 'Moderate', 3210, 'Mar–May · Oct–Dec', '/img/mp/ghorepani.jpg', 1.2, 0, 0, 'Private or small group', array['poon hill', 'ghorepani', 'ghandruk', 'annapurna', 'sunrise', 'short trek', 'pokhara', 'beginner'], 'The Annapurna Region – Poon Hill Trek (10 Days / 9 Nights) is a scenic Himalayan adventure combining cultural exploration and mountain trekking. The journey begins in Kathmandu with visits to ancient temples and UNESCO sites, followed by a beautiful drive to Pokhara — the gateway to the Annapurnas. The trek itself offers lush forests, waterfalls, charming Gurung villages, and the iconic sunrise from Poon Hill (3210 m), where the Annapurna and Dhaulagiri ranges glow in golden light.', array['Sunrise over Dhaulagiri and Annapurna from Poon Hill (3,210 m)', 'Gurung village of Ghandruk', 'Boat ride on Phewa Lake in Pokhara', 'Kathmandu and Patan sightseeing'], '[{"day": "Day 1", "title": "Kathmandu"}, {"day": "Day 2", "title": "Kathmandu → Pokhara"}, {"day": "Day 3", "title": "Pokhara → Nayapul → Tikhedhunga"}, {"day": "Day 4", "title": "Tikhedhunga → Ghorepani"}, {"day": "Day 5", "title": "Ghorepani → Poon Hill → Tadapani"}, {"day": "Day 6", "title": "Tadapani → Ghandruk"}, {"day": "Day 7", "title": "Ghandruk → Nayapul → Pokhara"}, {"day": "Day 8", "title": "Pokhara → Kathmandu"}, {"day": "Day 9", "title": "Kathmandu → Patan"}, {"day": "Day 10", "title": "Departure"}]'::jsonb, array['Accompanied by an English- or Russian-speaking guide throughout the route', 'Porter services on the trek (1 porter carries no more than 15 kg of luggage)', 'Transfers as per the program', 'Accommodation in cities (Kathmandu, Pokhara) in 3*/4*/5* hotels (double rooms)', 'Accommodation on the trek in mountain lodges (double rooms)', 'Breakfasts included in Kathmandu, Pokhara, and on the trek', 'One-hour boat ride on Phewa Lake', 'Excursions as per the program, all entrance tickets', 'Permit for entry to the Annapurna region, TIMS card', 'Welcome dinner with national cuisine and dancing'], 2, true),
  ('holiday-poon-hill-trek-chitwan', 'Holiday in Nepal: Poon Hill Trek & Chitwan', 'Annapurna', 'Trekking', 11, 0, 'Moderate', 3420, 'Mar–May · Oct–Dec', '/img/poonhill.jpg', 0.9, 0, 0, 'Private or small group', array['poon hill', 'ghandruk', 'chitwan', 'safari', 'pokhara', 'kathmandu', 'holiday'], 'An 11-day holiday that combines Kathmandu’s UNESCO sites, a short Annapurna trek via Ghandruk, Tadapani and Dobato to the Poon Hill sunrise, and jungle activities in Chitwan National Park. Flights between Kathmandu, Pokhara and Chitwan keep the travel days short.', array['Sunrise from Poon Hill (3,210 m)', 'Quiet ridge trail via Dobato (3,420 m)', 'Ghandruk village', 'Jungle walk, canoe ride and village visit in Chitwan'], '[{"day": "Day 1", "title": "Arrive in Kathmandu"}, {"day": "Day 2", "title": "Swayambhunath and Bhaktapur sightseeing"}, {"day": "Day 3", "title": "Fly to Pokhara, city sightseeing"}, {"day": "Day 4", "title": "Drive to Ghandruk, trek to Tadapani"}, {"day": "Day 5", "title": "Tadapani → Dobato (3,420 m)"}, {"day": "Day 6", "title": "Dobato → Ghorepani via Deurali"}, {"day": "Day 7", "title": "Poon Hill sunrise, trek to Ulleri, drive to Pokhara"}, {"day": "Day 8", "title": "Fly Pokhara → Chitwan"}, {"day": "Day 9", "title": "Jungle activities in Chitwan"}, {"day": "Day 10", "title": "Fly to Kathmandu"}, {"day": "Day 11", "title": "Departure"}]'::jsonb, array['Sightseeing/trekking as per the program.', 'Jungle activities in Chitwan as per the program.', 'Entrance fees and National park tickets as per the program.', 'TIMS card and ACAP (Annapurna Conservation Area Permit)', 'An English-speaking guide for sightseeing in cities as per the program.', 'English-speaking local guide for trekking in the Annapurna region.', 'One porter for the group during the trek.', 'Transfer in an AC Car for sightseeing in cities, Local jeep for pickup and drop off for trekking as per the program.', '3* Hotels on a single/twin sharing basis with breakfast in major cities (Kathmandu, Pokhara, and Chitwan).', 'Local tea house or guest house during trekking on a single/twin sharing basis with breakfast.', 'Full board (breakfast, Lunch, & Dinner) in Chitwan.', 'Mineral water during sightseeing in cities.'], 3, true),
  ('langtang-gosainkunda-trek', 'Langtang Valley & Gosainkunda Lake Trek', 'Langtang', 'Trekking', 11, 0, 'Challenging', 4300, 'Mar–May · Oct–Nov', '/img/mp/gosainkunda.jpg', 1.35, 0, 0, 'Private or small group', array['langtang', 'gosainkunda', 'kyanjin gompa', 'lake', 'close to kathmandu', 'quiet'], 'If you want a less crowded and peaceful trekking experience close to Kathmandu, the Langtang and Helambu regions are perfect for you. These areas were once hidden gems, and they’re slowly gaining popularity because of their raw beauty and rich cultural background.', array['Kyanjin Gompa in the Langtang valley', 'Sacred Gosainkunda Lake (4,300 m)', 'Quiet trails close to Kathmandu', 'Langtang National Park permit included'], '[{"day": "Day 1", "title": "Arrive in Kathmandu"}, {"day": "Day 2", "title": "Drive to Syabrubesi"}, {"day": "Day 3", "title": "Syabrubesi → Lama Hotel (2,470 m)"}, {"day": "Day 4", "title": "Lama Hotel → Mundu (3,543 m)"}, {"day": "Day 5", "title": "Kyanjin Gompa (3,811 m) and back to Mundu"}, {"day": "Day 6", "title": "Mundu → Pakhri"}, {"day": "Day 7", "title": "Pakhri → Sing Gompa (3,800 m)"}, {"day": "Day 8", "title": "Sing Gompa → Gosainkunda Lake (4,300 m)"}, {"day": "Day 9", "title": "Gosainkunda → Dhunche"}, {"day": "Day 10", "title": "Free day in Kathmandu"}, {"day": "Day 11", "title": "Departure"}]'::jsonb, array['Accommodation in a 4-star hotel in Kathmandu with breakfast (3 nights, single room)', 'Accommodation on the trek in lodges with breakfast (7 nights, single room)', 'All transfers and jeep rides are according to the program.', 'Services of an English-speaking guide for the entire trek', 'Services of a porter for the entire trek', 'All permits required for trekking in Nepal.', 'Permit for entry into Langtang National Park'], 4, true),
  ('mardi-himal-trek', 'Mardi Himal Trek', 'Annapurna', 'Trekking', 5, 0, 'Moderate', 4200, 'Mar–May · Oct–Dec', '/img/mp/mardi-himal.jpg', 0.75, 0, 0, 'Private or small group', array['mardi himal', 'machapuchare', 'fishtail', 'short trek', 'ridge', 'annapurna', 'pokhara'], 'Short but incredibly beautiful and spectacular trek in Nepal for both beginners and experienced hikers to the sacred Mount Machapuchare, home of Shiva! This is the only route that allows you to get so close to the sacred Machapuchare mountain!', array['The closest route to sacred Machapuchare', 'Sunrise from the 4,200 m viewpoint', 'Ridge walk with views of Annapurna I and Annapurna South', 'Good for beginners and experienced hikers'], '[{"day": "Day 1", "title": "Fly to Pokhara, drive to Pitam Deurali, trek to Rest Camp"}, {"day": "Day 2", "title": "Rest Camp → Low Camp → Badal Dada → High Camp"}, {"day": "Day 3", "title": "Sunrise at the 4,200 m viewpoint, back to Low Camp"}, {"day": "Day 4", "title": "Trek down to Siding, drive to Pokhara"}, {"day": "Day 5", "title": "Fly back to Kathmandu"}]'::jsonb, '{}'::text[], 5, true),
  ('muktinath-temple-trek', 'Trek to the Sacred Temple of Muktinath', 'Mustang', 'Pilgrimage', 10, 0, 'Moderate', 3710, 'Mar–Nov', '/img/mustang.jpg', 1.1, 0, 0, 'Private or small group', array['muktinath', 'kagbeni', 'jomsom', 'mustang', 'pilgrimage', 'temple', 'pokhara'], 'A 10-day journey to Muktinath, the temple at 3,710 m that is sacred to both Hindus and Buddhists. After Kathmandu, Bhaktapur and Pokhara you fly to Jomsom and walk through Kagbeni and Jharkot to the temple, then return via Pokhara, Patan and Boudhanath.', array['Muktinath Temple (3,710 m), holy to Hindus and Buddhists', 'Kagbeni, the gateway to Upper Mustang', 'Fly Pokhara ↔ Jomsom beside Dhaulagiri', 'Bhaktapur, Patan and Boudhanath'], '[{"day": "Day 1", "title": "Kathmandu"}, {"day": "Day 2", "title": "Bhaktapur – Kathmandu"}, {"day": "Day 3", "title": "Kathmandu – Pokhara (7–8 hours)"}, {"day": "Day 4", "title": "Pokhara – Jomsom – Kagbeni"}, {"day": "Day 5", "title": "Kagbeni – Jharkot – Muktinath"}, {"day": "Day 6", "title": "Muktinath – Jomsom"}, {"day": "Day 7", "title": "Jomsom – Pokhara"}, {"day": "Day 8", "title": "Pokhara – Kathmandu"}, {"day": "Day 9", "title": "Patan & Boudhanath Stupa"}, {"day": "Day 10", "title": "Departure from Kathmandu"}]'::jsonb, array['English- or Russian-speaking guide for the entire route', 'Porter service on the trek (1 porter carries up to 15 kg)', 'All transfers as per the program', 'Flight Pokhara – Jomsom – Pokhara', 'Accommodation in cities (Kathmandu, Pokhara) in 3/4/5*** hotels (twin rooms)', 'Accommodation during the trek in mountain lodges/tea houses (twin rooms)', 'Breakfasts included in Kathmandu, Pokhara, and during the trek', 'Boating on Phewa Lake (1 hour)', 'All excursions listed in the program, including entrance fees', 'Annapurna permit and TIMS card', 'Welcome dinner with traditional Nepali cuisine and cultural dance show'], 6, true),
  ('kailash-mansarovar-via-kerung-lhasa', 'Kailash Mansarovar Yatra via Kerung to Lhasa', 'Tibet', 'Pilgrimage', 16, 0, 'Challenging', 5600, 'May–Sep', '/img/mp/potala-snow.jpg', 1.3, 0, 0, 'Group departures', array['kailash', 'mansarovar', 'yatra', 'tibet', 'lhasa', 'kerung', 'parikrama', 'pilgrimage'], 'A 16-day yatra by road from Kathmandu across the Kerung border to Lake Mansarovar and the three-day Kailash Parikrama over the Dolma La, returning through Shigatse, Yamdrok Tso and Lhasa, with a flight back to Kathmandu.', array['Holy dip and puja at Lake Mansarovar', 'Kailash Parikrama over the Dolma La (5,600 m)', 'Potala Palace and Jokhang Temple in Lhasa', 'Turquoise Yamdrok Tso lake'], '[{"day": "Day 1", "title": "Arrive in Kathmandu"}, {"day": "Day 2", "title": "Pashupatinath, Jal Narayan and Guheshwari"}, {"day": "Day 3", "title": "Drive to Rasuwagadhi"}, {"day": "Day 4", "title": "Cross the border to Kerung"}, {"day": "Day 5", "title": "Drive to Saga"}, {"day": "Day 6", "title": "Drive to Lake Mansarovar"}, {"day": "Day 7", "title": "Puja and holy dip at Mansarovar, drive to Darchen"}, {"day": "Day 8", "title": "Parikrama day 1: Tarboche → Deraphuk"}, {"day": "Day 9", "title": "Parikrama day 2: over the Dolma La (5,600 m) to Zuthulphuk"}, {"day": "Day 10", "title": "Complete the Parikrama, drive towards Saga"}, {"day": "Day 11", "title": "Tashilhunpo Monastery, Shigatse"}, {"day": "Day 12", "title": "Yamdrok Tso lake and on to Lhasa"}, {"day": "Day 13", "title": "Potala Palace, Jokhang and Barkhor"}, {"day": "Day 14", "title": "Drepung, Sera and Norbulingka"}, {"day": "Day 15", "title": "Fly Lhasa → Kathmandu"}, {"day": "Day 16", "title": "Departure"}]'::jsonb, array['Luxury accommodation in Kathmandu with breakfast and dinner', 'All transfers and sightseeing as per the itinerary', 'Tibet visa and entry permits', 'Kailash Parikrama entrance fee', 'Best available hotel/guesthouse throughout the journey, including 2 nights during Parikrama', 'All meals (breakfast/lunch/dinner) as per program (including packed lunch during trek)', 'Experienced chef', 'English- or Russian-speaking Nepali guide in Nepal', 'English-speaking Tibetan guide in Tibet', 'Sherpa, luxury support bus, luggage truck, yak, and yak man during Parikrama', 'First aid, oxygen cylinder', 'Lake Manasarovar Parikrama by vehicle', 'Complimentary items from the company: Duffle bag, down jacket, and day backpack (as souvenirs)'], 7, true),
  ('kailash-mansarovar-via-lhasa', 'Kailash Mansarovar Tour via Lhasa', 'Tibet', 'Pilgrimage', 15, 0, 'Challenging', 5600, 'May–Sep', '/img/mp/lhasa.jpg', 0.85, 0, 0, 'Group departures', array['kailash', 'mansarovar', 'yatra', 'tibet', 'lhasa', 'parikrama', 'pilgrimage', 'fly'], 'A 15-day Kailash Mansarovar tour that flies from Kathmandu into Lhasa for the Potala Palace and Jokhang, drives across Tibet via Shigatse and Saga to Lake Mansarovar, completes the Kailash kora and returns overland via Kerung.', array['Fly into Lhasa: Potala Palace and Jokhang', 'Lake Mansarovar puja and havan', 'Three-day Kailash Parikrama', 'Kathmandu–Lhasa flight included'], '[{"day": "Day 1", "title": "Arrive in Kathmandu, programme briefing"}, {"day": "Day 2", "title": "Tibet visa processing"}, {"day": "Day 3", "title": "Visa day, optional sightseeing"}, {"day": "Day 4", "title": "Fly Kathmandu → Lhasa (3,700 m)"}, {"day": "Day 5", "title": "Potala Palace, Jokhang and Barkhor"}, {"day": "Day 6", "title": "Drive to Shigatse, Tashilhunpo Monastery"}, {"day": "Day 7", "title": "Drive to Saga"}, {"day": "Day 8", "title": "Drive to Lake Mansarovar"}, {"day": "Day 9", "title": "Puja and havan at Mansarovar"}, {"day": "Day 10", "title": "Parikrama day 1: Darchen → Diraphuk"}, {"day": "Day 11", "title": "Parikrama day 2: to Zuthulphuk"}, {"day": "Day 12", "title": "Complete the Parikrama, drive to Saga"}, {"day": "Day 13", "title": "Drive to Kerung"}, {"day": "Day 14", "title": "Drive back to Kathmandu"}, {"day": "Day 15", "title": "Departure"}]'::jsonb, array['Kathmandu → Lhasa flight', '4 nights in a 5★ hotel in Kathmandu (Hyatt, Radisson, Gokarna or similar) with full board', 'Deluxe hotels in Lhasa and the best available guesthouses on the route', 'All meals on the yatra, with a packed lunch on drive and kora days', 'Tibet visa, entry permit and Kailash kora fee', 'All transport and sightseeing in Nepal and Tibet', 'Experienced cook, English-speaking Nepalese guide and Chinese guide, Sherpa support', 'Luxury coach and a support truck for luggage', 'Yak and yak man to carry luggage on the kora', 'First aid and oxygen cylinder', 'Duffle bag, down jacket and day pack (bag and day pack are yours to keep)'], 8, true),
  ('nepal-tour-10-days', 'Nepal Tour: 10 Days / 9 Nights', 'Kathmandu · Lumbini', 'Culture', 10, 0, 'Easy', 2175, 'Oct–Apr', '/img/mp/phewa-boats.jpg', 1.25, 0, 0, 'Private or small group', array['kathmandu', 'nagarkot', 'bhaktapur', 'lumbini', 'buddha', 'namobuddha', 'manakamana', 'culture'], 'This 10-day Nepal tour offers a perfect blend of cultural heritage, spiritual sites, Himalayan viewpoints, and sacred Buddhist destinations. From the sunrise point of Nagarkot to the birthplace of Lord Buddha in Lumbini, the journey covers Nepal’s most iconic and spiritually significant places. The trip includes UNESCO sites, ancient temples, monasteries, panoramic hilltops, and local heritage towns—providing a deeply enriching cultural and natural experience.', array['Sunrise over the Himalaya from Nagarkot', 'Lumbini, birthplace of the Buddha', 'Namobuddha, Boudhanath and Pharping', 'Manakamana cable car and Chandragiri'], '[{"day": "Day 1", "title": "Kathmandu → Nagarkot"}, {"day": "Day 2", "title": "Nagarkot – Namobuddha – Bhaktapur – Nagarkot"}, {"day": "Day 3", "title": "Nagarkot → Kathmandu"}, {"day": "Day 4", "title": "Kathmandu – Boudhanath – Sankhu"}, {"day": "Day 5", "title": "Kathmandu – Pharping – Kirtipur"}, {"day": "Day 6", "title": "Kathmandu → Lumbini (Flight 30 min)"}, {"day": "Day 7", "title": "Lumbini"}, {"day": "Day 8", "title": "Lumbini → Kathmandu (Flight) – Patan – Chandragiri"}, {"day": "Day 9", "title": "Kathmandu – Manakamana – Kathmandu"}, {"day": "Day 10", "title": "Departure"}]'::jsonb, '{}'::text[], 9, true),
  ('nepal-mustang-tour', 'Nepal & Mustang Tour', 'Mustang · Pokhara', 'Culture', 14, 0, 'Easy', 3710, 'Mar–Nov', '/img/mp/mustang-village.jpg', 1.4, 0, 0, 'Private or small group', array['mustang', 'kagbeni', 'muktinath', 'marpha', 'pokhara', 'nagarkot', 'jeep'], 'This 14-day Nepal Tour offers a complete journey through Nepal’s cultural heritage, spiritual landmarks, Himalayan beauty, and the mystical landscapes of Mustang. From sunrise views in Nagarkot to ancient cities like Bhaktapur and Patan, sacred monasteries, lush Pokhara valleys, and high-altitude pilgrimage sites like Muktinath, this tour blends nature, history, culture, spirituality, and adventure. Travelers will explore UNESCO sites, visit ancient temples, enjoy serene lakes, experience mountain village life, and witness breathtaking Himalayan panoramas across the journey.', array['Kagbeni and Muktinath in Mustang', 'Apple town of Marpha and Kalopani', 'Nagarkot sunrise and Bhaktapur', 'Two days in Pokhara'], '[{"day": "Day 1", "title": "Kathmandu – Nagarkot"}, {"day": "Day 2", "title": "Nagarkot – Namobuddha – Bhaktapur – Nagarkot"}, {"day": "Day 3", "title": "Nagarkot – Kathmandu"}, {"day": "Day 4", "title": "Boudhanath – Sankhu"}, {"day": "Day 5", "title": "Kathmandu – Pharping – Swayambhunath"}, {"day": "Day 6", "title": "Kathmandu – Pokhara (~8 hours, 200 km)"}, {"day": "Day 7", "title": "Pokhara (813 m)"}, {"day": "Day 8", "title": "Pokhara – Kagbeni (2810 m, Mustang) ~7 hours (160 km)"}, {"day": "Day 9", "title": "Kagbeni – Muktinath – Marpha – Kalopani"}, {"day": "Day 10", "title": "Kalopani (2480 m)"}, {"day": "Day 11", "title": "Kalopani – Pokhara (~5 hours, 125 km)"}, {"day": "Day 12", "title": "Pokhara – Kathmandu (Flight ~25 min)"}, {"day": "Day 13", "title": "Kathmandu Durbar Square"}, {"day": "Day 14", "title": "Departure"}]'::jsonb, '{}'::text[], 10, true),
  ('grand-nepal-tour', 'Grand Nepal Tour', 'Kathmandu · Chitwan · Pokhara · Lumbini', 'Culture', 14, 0, 'Easy', 2175, 'Oct–Apr', '/img/mp/bhaktapur-square.jpg', 0.8, 0, 0, 'Private or small group', array['kathmandu', 'chitwan', 'pokhara', 'lumbini', 'nagarkot', 'safari', 'grand tour'], 'The Grand Nepal Tour is a complete 14-day journey covering Nepal’s heritage cities, Himalayan viewpoints, wildlife safaris, serene lakes, and sacred Buddhist sites. It combines culture, nature, adventure, and spirituality, ideal for travellers seeking a deeper and more diverse experience of Nepal. From Kathmandu’s UNESCO monuments to Nagarkot’s sunrise views, Chitwan’s jungle wildlife, Pokhara’s mountain lakes, and Lumbini’s peaceful monasteries, this tour offers the best of Nepal in one itinerary.', array['Kathmandu, Patan, Bhaktapur and Changu Narayan', 'Jungle activities in Chitwan', 'Free day and optional flights in Pokhara', 'Lumbini, birthplace of the Buddha'], '[{"day": "Day 1", "title": "Arrival in Kathmandu"}, {"day": "Day 2", "title": "Kathmandu & Patan Sightseeing"}, {"day": "Day 3", "title": "Pashupatinath, Boudhanath & Gokarna"}, {"day": "Day 4", "title": "Kathmandu → Bhaktapur → Nagarkot"}, {"day": "Day 5", "title": "Nagarkot Sunrise & Changu Narayan"}, {"day": "Day 6", "title": "Kathmandu → Chitwan (Flight)"}, {"day": "Day 7", "title": "Chitwan Jungle Activities"}, {"day": "Day 8", "title": "Chitwan → Pokhara (Flight)"}, {"day": "Day 9", "title": "Pokhara Sightseeing + Optional Flights"}, {"day": "Day 10", "title": "Free Day in Pokhara"}, {"day": "Day 11", "title": "Pokhara → Lumbini (Flight)"}, {"day": "Day 12", "title": "Lumbini → Kathmandu (Flight)"}, {"day": "Day 13", "title": "Pharping – Kirtipur – Chobhar"}, {"day": "Day 14", "title": "Departure"}]'::jsonb, '{}'::text[], 11, true),
  ('golden-triangle-nepal', 'Holidays in Nepal: The Golden Triangle', 'Kathmandu · Pokhara · Chitwan', 'Culture', 8, 0, 'Easy', 2175, 'Oct–Apr', '/img/chitwan.jpg', 1.2, 0, 0, 'Private or small group', array['golden triangle', 'kathmandu', 'pokhara', 'chitwan', 'safari', 'nagarkot', 'family'], 'The Golden Triangle Tour of Nepal is an 8-day journey through the country’s most iconic destinations—mountains, heritage cities, lakes, and wildlife. From the Himalayan sunrise viewpoint of Nagarkot to the medieval charm of Bhaktapur, the scenic beauty of Pokhara, and the wildlife adventures of Chitwan, this tour blends culture, nature, and soft adventure. It is ideal for travelers seeking a diverse and immersive Nepal experience.', array['Nagarkot sunrise and Bhaktapur', 'Boat ride on Phewa Lake', 'Safari in Chitwan National Park', 'Hotel choice: 3★ or 4★'], '[{"day": "Day 1", "title": "Kathmandu → Nagarkot"}, {"day": "Day 2", "title": "Nagarkot → Bhaktapur → Kathmandu"}, {"day": "Day 3", "title": "Kathmandu → Pokhara"}, {"day": "Day 4", "title": "Pokhara Sightseeing"}, {"day": "Day 5", "title": "Pokhara → Chitwan"}, {"day": "Day 6", "title": "Chitwan Safari"}, {"day": "Day 7", "title": "Chitwan → Kathmandu"}, {"day": "Day 8", "title": "Kathmandu → Departure"}]'::jsonb, array['Accommodation in double rooms at hotels', 'In Kathmandu and Pokhara, breakfasts', 'In Chitwan: three meals a day (full board)', 'In Nagarkot: breakfast + dinner', 'All entrance fees for the sightseeing program', 'Elephant-back safari in Chitwan', 'Boat ride in Pokhara', 'All transfers as per the itinerary', 'Cultural program and boat ride in Chitwan', 'Mineral water daily on the bus', 'Services of an English- or Russian-speaking guide throughout the program'], 12, true),
  ('grand-tour-of-nepal', 'Grand Tour of Nepal', 'Kathmandu · Pokhara', 'Culture', 8, 0, 'Easy', 2175, 'Oct–Apr', '/img/mp/nagarkot.jpg', 0.9, 0, 0, 'Private or small group', array['kathmandu', 'nagarkot', 'patan', 'pokhara', 'begnas', 'manakamana', 'rafting'], 'The Grand Tour of Nepal is an 8-day cultural and scenic journey through the Himalayan heartland, blending ancient heritage sites with breathtaking natural landscapes. From the sunrise viewpoints of Nagarkot and the medieval streets of Bhaktapur to the serene lakes of Pokhara and the spiritual power of Manakamana, this tour showcases the best of Nepal’s culture, history, spirituality, and nature. Ideal for travelers seeking a balanced experience of mountains, temples, culture, soft adventure, and relaxation.', array['Nagarkot sunrise and Bhaktapur', 'Rafting on the Trishuli on the way to Pokhara', 'Begnas Lake', 'Manakamana Temple'], '[{"day": "Day 1", "title": "Arrival in Kathmandu → Transfer to Nagarkot"}, {"day": "Day 2", "title": "Nagarkot Sunrise → Bhaktapur → Kathmandu"}, {"day": "Day 3", "title": "Kathmandu → Patan City Tour → Kathmandu"}, {"day": "Day 4", "title": "Kathmandu → Trishuli Rafting → Pokhara"}, {"day": "Day 5", "title": "Pokhara City Tour"}, {"day": "Day 6", "title": "Pokhara → Begnas Lake → Pokhara"}, {"day": "Day 7", "title": "Pokhara → Manakamana Temple → Kathmandu"}, {"day": "Day 8", "title": "Departure from Kathmandu"}]'::jsonb, array['Accommodation in the listed hotels as per the program in Nepal', 'Meals: Breakfasts in Kathmandu and Pokhara', 'In Nagarkot: Breakfast + Dinner', 'Mini trekking experience', 'Boat ride on Phewa Lake in Pokhara', 'All transfers as per the program', 'Accompaniment by an English- or Russian-speaking guide throughout the tour', 'Bottled mineral water is provided on the bus'], 13, true),
  ('land-of-polyandry-humla', 'Holidays in Nepal: The Land of Polyandry', 'Humla (Simikot)', 'Culture', 16, 0, 'Moderate', 3000, 'Apr–Oct', '/img/mp/kathmandu-durbar.jpg', 1.35, 0, 0, 'Small group', array['humla', 'simikot', 'polyandry', 'homestay', 'remote', 'culture', 'village'], 'This unique 16-day cultural expedition takes you deep into the remote Humla region of Northwest Nepal, one of the few places in the world where traditional polyandry is still practiced. The journey blends UNESCO heritage sites of Kathmandu with rare cultural immersion in the villages of Buraunse and Bargau, allowing travelers to live with local families, observe ancient customs, and experience rural Himalayan life unchanged for centuries. The tour also includes scenic domestic flights, gentle treks, and a rare opportunity to witness shamanic rituals and ancient Himalayan traditions.', array['Remote Humla, reached by flights via Nepalgunj', 'Homestays in Buraunse and Bargau villages', 'One of the few places where polyandry is still practised', 'Kathmandu UNESCO sites'], '[{"day": "Day 1", "title": "Arrival in Kathmandu"}, {"day": "Day 2", "title": "Kathmandu Sightseeing"}, {"day": "Day 3", "title": "Patan Visit → Flight to Nepalgunj"}, {"day": "Day 4", "title": "Nepalgunj → Simikot"}, {"day": "Day 5", "title": "Trek to Buraunse"}, {"day": "Day 6–8", "title": "Buraunse Village Stay"}, {"day": "Day 9", "title": "Trek to Bargau"}, {"day": "Day 10–12", "title": "Bargau Village Stay"}, {"day": "Day 13", "title": "Return to Simikot"}, {"day": "Day 14", "title": "Simikot → Nepalgunj → Kathmandu"}, {"day": "Day 15", "title": "Kathmandu Free Day"}, {"day": "Day 16", "title": "Departure"}]'::jsonb, array['Accommodation in single rooms in hotels in the cities; village accommodation is with local families (homestay).', 'Meals: Breakfasts in Kathmandu and Nepalgunj', 'In the villages: Full board (3 meals per day).', 'All entrance fees for the sightseeing program.', 'All permits for trekking and visiting the special Humla region (Simikot).', 'All transfers in a private vehicle according to the itinerary.', 'Domestic flights: Kathmandu – Nepalgunj', 'Simikot and return (Simikot – Nepalgunj – Kathmandu) with a local airline.', 'Daily bottled mineral water in the vehicle.', 'Accompaniment by an English- or Russian-speaking guide throughout the entire route.'], 14, true),
  ('nepal-economy-tour', 'Nepal Economy Tour: Kathmandu & Pokhara', 'Kathmandu · Pokhara', 'Culture', 7, 0, 'Easy', 1600, 'All year', '/img/pokhara.jpg', 0.75, 0, 0, 'Private or small group', array['budget', 'economy', 'kathmandu', 'pokhara', 'bhaktapur', 'short'], 'The Nepal Economy Tour is a well-designed 7-day program covering Nepal’s cultural capital, Kathmandu, and the natural paradise of Pokhara. This itinerary blends UNESCO World Heritage Sites, medieval architecture, spiritual temples, Himalayan panoramas, scenic lakes, caves, waterfalls, and local markets. Perfect for travelers seeking a budget-friendly yet meaningful introduction to Nepal’s culture, spirituality, and nature.', array['Kathmandu and Bhaktapur UNESCO sites', 'Boat ride and mini trek in Pokhara', 'Caves, waterfalls and local markets', '3★ hotels with breakfast'], '[{"day": "Day 1", "title": "Arrival in Kathmandu"}, {"day": "Day 2", "title": "Bhaktapur – Kathmandu"}, {"day": "Day 3", "title": "Kathmandu → Pokhara"}, {"day": "Day 4", "title": "Pokhara Sightseeing"}, {"day": "Day 5", "title": "Pokhara Activities"}, {"day": "Day 6", "title": "Pokhara → Kathmandu"}, {"day": "Day 7", "title": "Departure from Kathmandu"}]'::jsonb, array['Accommodation in the hotels indicated according to the program in Nepal', 'Meals Kathmandu, Pokhara: breakfasts', 'All entrance tickets according to the excursion program', 'Mini trek in Pokhara', 'Boat ride in Pokhara', 'All transfers as per the program', 'Transfer Kathmandu – Pokhara', 'Kathmandu by tourist bus', 'Mineral water in the car', 'Accompaniment by an English- or Russian-speaking guide in Kathmandu and Pokhara'], 15, true),
  ('amazing-nepal', 'Amazing Nepal', 'Kathmandu · Pokhara · Chitwan', 'Culture', 9, 0, 'Easy', 2175, 'Oct–Apr', '/img/mp/swayambhu.jpg', 1.1, 0, 0, 'Private or small group', array['kathmandu', 'nagarkot', 'patan', 'rafting', 'pokhara', 'chitwan', 'safari'], 'A 9-day tour of Nepal’s highlights: sunrise at Nagarkot, Bhaktapur and Patan, rafting on the Trishuli River on the way to Pokhara, and two days in Chitwan with an elephant safari, boat ride and cultural programme.', array['Nagarkot hilltop and Bhaktapur', 'Rafting on the Trishuli River', 'Boat ride in Pokhara', 'Elephant safari and cultural evening in Chitwan'], '[{"day": "Day 1", "title": "Arrival in Kathmandu – Transfer to the Hilltop of Nagarkot"}, {"day": "Day 2", "title": "Nagarkot – Bhaktapur – Kathmandu"}, {"day": "Day 3", "title": "Kathmandu – Patan"}, {"day": "Day 4", "title": "Kathmandu – Rafting on the Trishuli River – Pokhara"}, {"day": "Day 5", "title": "Pokhara"}, {"day": "Day 6", "title": "Pokhara – Chitwan"}, {"day": "Day 7", "title": "Chitwan"}, {"day": "Day 8", "title": "Chitwan – Kathmandu"}, {"day": "Day 9", "title": "Departure from Kathmandu"}]'::jsonb, array['Accommodation in the specified hotels (twin-sharing basis) as per the program in Nepal', 'Kathmandu and Pokhara: Breakfast only', 'Nagarkot: Breakfast and Dinner', 'Chitwan: Full board (Breakfast, Lunch, Dinner)', 'All transfers by air-conditioned vehicle according to the itinerary', 'Domestic flight: Chitwan – Kathmandu', 'English- or Russian-speaking guide throughout the tour', 'All entrance fees for sightseeing as per the program', 'Elephant safari in Chitwan', 'Boat ride in Pokhara', 'Cultural program and boat ride in Chitwan', 'Daily bottled mineral water'], 16, true),
  ('bhutan-tour', 'Bhutan Tour', 'Bhutan', 'Culture', 4, 0, 'Moderate', 3120, 'Mar–May · Sep–Nov', '/img/mp/bhutan.jpg', 1.3, 0, 0, 'Private or small group', array['bhutan', 'paro', 'thimphu', 'tigers nest', 'taktsang', 'monastery'], 'Bhutan, a serene Himalayan kingdom, is known for its Mahayana Buddhist culture, untouched natural beauty, and Gross National Happiness philosophy. Isolated for centuries, the country has preserved its unique spiritual traditions, pristine landscapes, and vibrant heritage. With ancient monasteries, rich history, and warm people, Bhutan offers visitors a blend of peace, culture, spirituality, and mountain charm.', array['Hike to Tiger’s Nest (Taktsang) Monastery', 'Thimphu sightseeing', 'Paro valley', 'Short four-day trip'], '[{"day": "Day 1", "title": "Arrive Paro – Drive to Thimphu (55 km / 1.5 hrs)"}, {"day": "Day 2", "title": "Thimphu Sightseeing"}, {"day": "Day 3", "title": "Thimphu – Paro & Tiger’s Nest Hike"}, {"day": "Day 4", "title": "Depart Paro"}]'::jsonb, '{}'::text[], 17, true),
  ('nepal-bhutan-tour', 'Nepal & Bhutan Tour', 'Nepal · Bhutan', 'Culture', 13, 0, 'Easy', 2175, 'Mar–May · Sep–Nov', '/img/kathmandu.jpg', 0.85, 0, 0, 'Private or small group', array['nepal', 'bhutan', 'paro', 'thimphu', 'pokhara', 'chitwan', 'two countries'], 'A 13-day journey across two Himalayan countries: Kathmandu, Nagarkot, Pokhara and Chitwan in Nepal, then Paro and Thimphu in Bhutan, with 4-star hotels throughout.', array['Kathmandu, Patan and Nagarkot', 'Pokhara and Chitwan', 'Paro and Thimphu in Bhutan', '4★ hotels throughout'], '[{"day": "Day 1", "title": "Kathmandu → Nagarkot"}, {"day": "Day 2", "title": "Kathmandu – Patan – Kathmandu"}, {"day": "Day 3", "title": "Kathmandu → Pokhara"}, {"day": "Day 4", "title": "Pokhara Sightseeing"}, {"day": "Day 5", "title": "Pokhara → Chitwan"}, {"day": "Day 6", "title": "Chitwan Activities"}, {"day": "Day 7", "title": "Chitwan → Kathmandu"}, {"day": "Day 8", "title": "Kathmandu Walking Tour"}, {"day": "Day 9", "title": "Kathmandu → Paro → Thimphu"}, {"day": "Day 10", "title": "Thimphu → Paro"}, {"day": "Day 11", "title": "Paro"}, {"day": "Day 12", "title": "Paro → Kathmandu"}, {"day": "Day 13", "title": "Kathmandu"}]'::jsonb, '{}'::text[], 18, true)
on conflict (slug) do update set
  title = excluded.title, region = excluded.region, category = excluded.category, days = excluded.days,
  price_usd = excluded.price_usd, difficulty = excluded.difficulty, max_alt_m = excluded.max_alt_m, season = excluded.season,
  img = excluded.img, ratio = excluded.ratio, rating = excluded.rating, reviews = excluded.reviews, group_size = excluded.group_size,
  tags = excluded.tags, summary = excluded.summary, highlights = excluded.highlights, itinerary = excluded.itinerary,
  includes = excluded.includes, sort_order = excluded.sort_order, published = true, updated_at = now();

update public.tours set published = false, updated_at = now() where slug not in ('everest-base-camp-trek', 'annapurna-circuit-trek', 'ghorepani-poon-hill-trek', 'holiday-poon-hill-trek-chitwan', 'langtang-gosainkunda-trek', 'mardi-himal-trek', 'muktinath-temple-trek', 'kailash-mansarovar-via-kerung-lhasa', 'kailash-mansarovar-via-lhasa', 'nepal-tour-10-days', 'nepal-mustang-tour', 'grand-nepal-tour', 'golden-triangle-nepal', 'grand-tour-of-nepal', 'land-of-polyandry-humla', 'nepal-economy-tour', 'amazing-nepal', 'bhutan-tour', 'nepal-bhutan-tour');

-- ===== 20261216001500_review_replies.sql =====
-- Partners can post one public reply to each approved review of their own property
-- (shown under the review; editable). Only through partner_reply_review(), which checks ownership.
alter table public.reviews add column if not exists partner_reply text check (partner_reply is null or char_length(partner_reply) between 2 and 1000);
alter table public.reviews add column if not exists partner_reply_at timestamptz;

create or replace function public.partner_reply_review(review uuid, reply text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'Please log in.'; end if;
  if reply is not null and char_length(trim(reply)) < 2 then raise exception 'Please write a reply.'; end if;
  update public.reviews r
     set partner_reply = nullif(trim(reply), ''), partner_reply_at = case when nullif(trim(reply), '') is null then null else now() end
   where r.id = review
     and r.approved
     and exists (
       select 1 from public.stays s join public.partners p on p.id = s.partner_id
        where s.slug = r.stay_slug and p.owner_id = (select auth.uid()) and p.status = 'approved'
     );
  if not found then raise exception 'You can only reply to reviews of your own property.'; end if;
end $$;

revoke all on function public.partner_reply_review(uuid, text) from public, anon;
grant execute on function public.partner_reply_review(uuid, text) to authenticated;

-- ===== 20261216001600_listing_brand.sql =====
-- Brand profile for partner listings: logos (square, wide, dark-background), tagline and short bio.
-- Images go in the existing public listing-photos bucket (the partner's own folder).
alter table public.stays add column if not exists logo_url text check (logo_url is null or char_length(logo_url) <= 500);
alter table public.stays add column if not exists logo_wide_url text check (logo_wide_url is null or char_length(logo_wide_url) <= 500);
alter table public.stays add column if not exists logo_dark_url text check (logo_dark_url is null or char_length(logo_dark_url) <= 500);
alter table public.stays add column if not exists tagline text check (tagline is null or char_length(tagline) <= 80);
alter table public.stays add column if not exists short_bio text check (short_bio is null or char_length(short_bio) <= 250);

grant update (logo_url, logo_wide_url, logo_dark_url, tagline, short_bio) on public.stays to authenticated;

-- ===== 20261216001700_partners_not_customers.sql =====
-- Partner (hotel / homestay owner) accounts are kept separate from customer accounts:
-- a signed-in partner account cannot place customer bookings (website, app or any API call).

create or replace function public.is_partner_account(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.partners where owner_id = uid);
$$;
revoke all on function public.is_partner_account(uuid) from public, anon;
grant execute on function public.is_partner_account(uuid) to authenticated;

create or replace function public.block_partner_bookings() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.user_id is not null and public.is_partner_account(new.user_id) then
    raise exception 'This is a partner account. Partner accounts cannot make customer bookings — please use a personal account.';
  end if;
  return new;
end $$;

drop trigger if exists bookings_block_partners on public.bookings;
create trigger bookings_block_partners before insert on public.bookings
  for each row execute function public.block_partner_bookings();
-- Staff can permanently delete a partner's property listing (hotel / homestay).
-- Removes the listing, its room types, room calendar and reviews. Past bookings are kept for the records
-- (their link to the listing is cleared). Refused while the property still has upcoming bookings — cancel
-- those first, or use "Hide (pause)" instead. The partner account itself stays, so they can list again.
create or replace function public.admin_delete_listing(stay text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  n int;
  title text;
begin
  if not (select public.is_admin()) then raise exception 'Staff only.'; end if;
  select name into title from public.stays where slug = stay and partner_id is not null;
  if title is null then raise exception 'Listing not found.'; end if;

  select count(*) into n from public.bookings b
   where b.stay_slug = stay
     and b.status <> 'cancelled'
     and coalesce(b.partner_status, 'pending') in ('pending', 'accepted')
     and coalesce(b.end_date, b.start_date) >= current_date;
  if n > 0 then
    raise exception 'This property has % upcoming booking(s). Cancel them first, or use Hide (pause) instead.', n;
  end if;

  delete from public.stays where slug = stay;
  return title;
end $$;

revoke all on function public.admin_delete_listing(text) from public, anon;
grant execute on function public.admin_delete_listing(text) to authenticated;
-- Staff "Users & guests" page: every account with its email, last sign-in, bookings and spend.
-- Read-only and admin-only (emails live in auth.users, which the website can't read directly).
create or replace function public.admin_users()
returns table (
  id uuid, email text, full_name text, phone text, country text, role text, created_at timestamptz,
  last_sign_in_at timestamptz, is_partner boolean, bookings bigint, spent_npr numeric, spent_usd numeric
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (select public.is_admin()) then raise exception 'Staff only.'; end if;
  return query
  select u.id, u.email::text, p.full_name, p.phone, p.country, coalesce(p.role, 'customer'), u.created_at, u.last_sign_in_at,
         exists (select 1 from public.partners pa where pa.owner_id = u.id),
         (select count(*) from public.bookings b where b.user_id = u.id),
         (select coalesce(sum(b.total_npr), 0)::numeric from public.bookings b where b.user_id = u.id and b.status <> 'cancelled'),
         (select coalesce(sum(b.amount_paid), 0)::numeric from public.bookings b where b.user_id = u.id and b.paid_at is not null and b.amount_currency ilike 'usd')
    from auth.users u
    left join public.profiles p on p.id = u.id
   order by u.created_at desc;
end $$;

revoke all on function public.admin_users() from public, anon;
grant execute on function public.admin_users() to authenticated;
-- One account = one role. Admin accounts only use the admin dashboard, partner accounts only the partner
-- portal, customer accounts only the customer area.
--   • Admin and partner accounts can't make customer bookings.
--   • Admin accounts and customer accounts that already have bookings can't become partners
--     (a partner must sign up with a separate business account).

create or replace function public.account_role(uid uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (select 1 from public.profiles p where p.id = uid and p.role = 'admin') then 'admin'
    when exists (select 1 from public.partners pa where pa.owner_id = uid) then 'partner'
    else 'customer'
  end
$$;
revoke all on function public.account_role(uuid) from public, anon;
grant execute on function public.account_role(uuid) to authenticated;

-- Signed-in user's own role (used by the website and app to pick the right dashboard).
create or replace function public.my_account_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$ select public.account_role((select auth.uid())) $$;
revoke all on function public.my_account_role() from public, anon;
grant execute on function public.my_account_role() to authenticated;

create or replace function public.block_partner_bookings()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare r text;
begin
  if new.user_id is null then return new; end if;
  r := public.account_role(new.user_id);
  if r = 'partner' then
    raise exception 'This is a partner account. Partner accounts cannot make customer bookings — please use a personal account.';
  elsif r = 'admin' then
    raise exception 'This is an admin account. Admin accounts cannot make customer bookings — please use a personal account.';
  end if;
  return new;
end $$;

create or replace function public.partners_only_business_accounts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.profiles p where p.id = new.owner_id and p.role = 'admin') then
    raise exception 'This is an admin account. Please create a separate business account to become a partner.';
  end if;
  if exists (select 1 from public.bookings b where b.user_id = new.owner_id) then
    raise exception 'This is a traveller account with bookings. Please create a separate business account (your hotel email) to become a partner.';
  end if;
  return new;
end $$;

drop trigger if exists partners_only_business_accounts on public.partners;
create trigger partners_only_business_accounts before insert on public.partners
  for each row execute function public.partners_only_business_accounts();

-- ===== 20261218000100_partner_alerts.sql =====
-- Automatic partner / booking emails. Database triggers call the partner-alerts edge function through pg_net:
--   partner row created            → team: "new partner started onboarding" (their contact details)
--   partner status → submitted     → team: "application to review"
--   listing status → pending       → team: "listing to approve"
--   partner-stay booking created   → hotel + team + guest
--   hotel accepts / declines       → guest + team
-- The function URL and its shared secret live in Supabase Vault (names below), never in this file:
--   select vault.create_secret('<random>', 'alerts_hook_secret');
--   select vault.create_secret('https://<ref>.supabase.co/functions/v1/partner-alerts', 'alerts_hook_url');
-- The function reads the secret back with public.alerts_hook_secret() (service_role only).
create extension if not exists pg_net with schema extensions;

create or replace function public.fire_alert(event text, ref text) returns void
language plpgsql security definer set search_path = '' as $$
declare u text; s text;
begin
  select decrypted_secret into u from vault.decrypted_secrets where name = 'alerts_hook_url';
  select decrypted_secret into s from vault.decrypted_secrets where name = 'alerts_hook_secret';
  if u is null or s is null then return; end if;
  perform net.http_post(
    url := u,
    body := jsonb_build_object('event', event, 'id', ref),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-alerts-secret', s),
    timeout_milliseconds := 20000
  );
exception when others then
  -- an alert must never block the partner's or guest's action
  raise warning 'fire_alert % % failed: %', event, ref, sqlerrm;
end $$;
revoke all on function public.fire_alert(text, text) from public, anon, authenticated;

create or replace function public.alert_partners() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform public.fire_alert('partner_started', new.id::text);
    if new.status = 'submitted' then perform public.fire_alert('partner_submitted', new.id::text); end if;
  elsif new.status = 'submitted' and old.status is distinct from 'submitted' then
    perform public.fire_alert('partner_submitted', new.id::text);
  end if;
  return null;
end $$;
drop trigger if exists partners_alerts on public.partners;
create trigger partners_alerts after insert or update of status on public.partners
  for each row execute function public.alert_partners();

create or replace function public.alert_stays() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.partner_id is not null and new.status = 'pending' and (tg_op = 'INSERT' or old.status is distinct from 'pending') then
    perform public.fire_alert('listing_submitted', new.slug);
  end if;
  return null;
end $$;
drop trigger if exists stays_alerts on public.stays;
create trigger stays_alerts after insert or update of status on public.stays
  for each row execute function public.alert_stays();

create or replace function public.alert_bookings() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.partner_id is null then return null; end if;
  if tg_op = 'INSERT' then
    if new.partner_status = 'pending' then perform public.fire_alert('booking_new', new.id::text); end if;
  elsif new.partner_status in ('accepted', 'declined') and old.partner_status = 'pending' then
    perform public.fire_alert('booking_answered', new.id::text);
  end if;
  return null;
end $$;
drop trigger if exists bookings_alerts on public.bookings;
create trigger bookings_alerts after insert or update of partner_status on public.bookings
  for each row execute function public.alert_bookings();

revoke all on function public.alert_partners() from public, anon, authenticated;
revoke all on function public.alert_stays() from public, anon, authenticated;
revoke all on function public.alert_bookings() from public, anon, authenticated;

-- The edge function reads the shared secret through this (service_role only), so no separate function secret is needed.
create or replace function public.alerts_hook_secret() returns text
language sql stable security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'alerts_hook_secret';
$$;
revoke all on function public.alerts_hook_secret() from public, anon, authenticated;
grant execute on function public.alerts_hook_secret() to service_role;


-- ===== 20261218000200_page_views.sql =====
-- Anonymous visit tracking for the Sales & Analytics funnel. One row per page opened on the website or in the app.
-- No personal data: a random per-visit id (made in the browser / app, reset each visit), the page path, what kind
-- of page it is, website or app, and the referring site's domain. No user id, email or IP address is stored.
create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  visit_id text not null,
  path text not null,
  kind text not null,          -- home | browse | property | tour | other
  slug text,
  source text not null,        -- web | app
  referrer text
);
create index if not exists page_views_created_idx on public.page_views (created_at);
alter table public.page_views enable row level security;
-- no policies: nobody reads or writes the table directly; writes go through track_view(), reads through admin_visit_stats()

create or replace function public.track_view(visit text, page text, page_kind text, page_slug text default null, src text default 'web', ref text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(length(visit), 0) not between 8 and 64 or coalesce(length(page), 0) = 0 then return; end if;
  if page_kind not in ('home', 'browse', 'property', 'tour', 'other') then page_kind := 'other'; end if;
  -- simple flood guard: at most 300 page views per visit id per hour
  if (select count(*) from public.page_views where visit_id = visit and created_at > now() - interval '1 hour') >= 300 then return; end if;
  insert into public.page_views (visit_id, path, kind, slug, source, referrer)
  values (visit, left(page, 200), page_kind, left(page_slug, 120), case when src = 'app' then 'app' else 'web' end, left(ref, 120));
end $$;
revoke all on function public.track_view(text, text, text, text, text, text) from public;
grant execute on function public.track_view(text, text, text, text, text, text) to anon, authenticated;

-- Aggregates for the admin dashboard (admins only).
create or replace function public.admin_visit_stats(from_day date, to_day date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'permission denied'; end if;
  with v as (
    select * from public.page_views
     where created_at >= (from_day::timestamp at time zone 'Asia/Kathmandu')
       and created_at < ((to_day + 1)::timestamp at time zone 'Asia/Kathmandu')
  ), per_visit as (
    select visit_id, bool_or(kind in ('browse', 'property', 'tour')) as browsed, bool_or(kind = 'property') as property, bool_or(kind = 'tour') as tour
      from v group by visit_id
  )
  select jsonb_build_object(
    'views', (select count(*) from v),
    'visits', (select count(*) from per_visit),
    'browsed', (select count(*) from per_visit where browsed),
    'property', (select count(*) from per_visit where property),
    'tour', (select count(*) from per_visit where tour),
    'web', (select count(distinct visit_id) from v where source = 'web'),
    'app', (select count(distinct visit_id) from v where source = 'app'),
    'daily', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'visits', n, 'views', m) order by d)
                         from (select (created_at at time zone 'Asia/Kathmandu')::date d, count(distinct visit_id) n, count(*) m from v group by 1) x), '[]'),
    'pages', coalesce((select jsonb_agg(jsonb_build_object('path', path, 'kind', kind, 'views', n, 'visits', u) order by n desc)
                         from (select path, min(kind) kind, count(*) n, count(distinct visit_id) u from v group by path order by count(*) desc limit 10) x), '[]'),
    'referrers', coalesce((select jsonb_agg(jsonb_build_object('referrer', referrer, 'visits', n) order by n desc)
                         from (select referrer, count(distinct visit_id) n from v where referrer is not null group by referrer order by 2 desc limit 6) x), '[]')
  ) into r;
  return r;
end $$;
revoke all on function public.admin_visit_stats(date, date) from public, anon;
grant execute on function public.admin_visit_stats(date, date) to authenticated;
