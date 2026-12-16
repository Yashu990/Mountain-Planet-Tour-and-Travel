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
