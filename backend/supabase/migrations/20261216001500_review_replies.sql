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
