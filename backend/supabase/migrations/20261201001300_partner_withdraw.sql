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
