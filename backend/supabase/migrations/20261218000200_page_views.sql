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
