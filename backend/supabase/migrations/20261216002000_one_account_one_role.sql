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
