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
