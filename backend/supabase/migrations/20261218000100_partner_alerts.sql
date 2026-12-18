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
