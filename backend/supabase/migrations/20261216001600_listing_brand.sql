-- Brand profile for partner listings: logos (square, wide, dark-background), tagline and short bio.
-- Images go in the existing public listing-photos bucket (the partner's own folder).
alter table public.stays add column if not exists logo_url text check (logo_url is null or char_length(logo_url) <= 500);
alter table public.stays add column if not exists logo_wide_url text check (logo_wide_url is null or char_length(logo_wide_url) <= 500);
alter table public.stays add column if not exists logo_dark_url text check (logo_dark_url is null or char_length(logo_dark_url) <= 500);
alter table public.stays add column if not exists tagline text check (tagline is null or char_length(tagline) <= 80);
alter table public.stays add column if not exists short_bio text check (short_bio is null or char_length(short_bio) <= 250);

grant update (logo_url, logo_wide_url, logo_dark_url, tagline, short_bio) on public.stays to authenticated;
