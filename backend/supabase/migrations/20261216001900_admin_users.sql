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
