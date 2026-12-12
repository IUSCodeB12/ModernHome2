-- ---------------------------------------------------------------------------
-- First-party, cookie-free site analytics.
--
-- The site had no visitor tracking at all, so "how many people visited last
-- month?" had no answer. Third-party analytics would mean a consent banner and
-- shipping visitor data off-shore; this keeps it in our own database, readable
-- only by admins.
--
-- Privacy shape:
--   * No cookies. `visitor_id` is a hash of (secret, Melbourne date, IP, UA)
--     computed in app/api/track — the IP is never stored, and because the
--     date is in the hash the same person gets a new id tomorrow. "Visitors"
--     therefore means unique visitors per day, summed across the range.
--   * No customer link: the tracker doesn't run on /portal, /admin or /auth,
--     and rows carry no user id.
--
-- Writes come only from the service-role client in the track route — there is
-- deliberately no insert policy, so the anon key can't spam the table.
-- ---------------------------------------------------------------------------

create table public.site_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  type text not null check (type in ('pageview', 'quote_start', 'quote_submit')),
  path text not null check (char_length(path) <= 300),
  visitor_id text not null check (char_length(visitor_id) <= 32),
  referrer_host text,
  -- Grouped channel ('google', 'facebook', 'direct', or a host / utm_source).
  source text not null default 'direct',
  utm_medium text,
  utm_campaign text,
  device text,
  browser text,
  country text,
  region text
);

create index site_events_created_idx on public.site_events (created_at);
create index site_events_type_created_idx on public.site_events (type, created_at);
create index site_events_visitor_created_idx on public.site_events (visitor_id, created_at);

alter table public.site_events enable row level security;

create policy "site_events_admin_read" on public.site_events
  for select
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- site_stats: every number the admin analytics page shows, aggregated here so
-- the page never pulls raw rows. Days are bucketed in Australia/Melbourne,
-- matching the rest of the app.
-- ---------------------------------------------------------------------------
create function public.site_stats(p_from timestamptz, p_to timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_prev_from timestamptz := p_from - (p_to - p_from);
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Not authorised' using errcode = '42501';
  end if;

  with ev as (
    select *, (created_at at time zone 'Australia/Melbourne')::date as day
    from public.site_events
    where created_at >= p_from and created_at < p_to
  ),
  prev as (
    select *, (created_at at time zone 'Australia/Melbourne')::date as day
    from public.site_events
    where created_at >= v_prev_from and created_at < p_from
  ),
  daily as (
    select day,
      count(distinct visitor_id) as visitors,
      count(*) filter (where type = 'pageview') as pageviews
    from ev group by day
  ),
  pv as (select * from ev where type = 'pageview')
  select jsonb_build_object(
    'totals', jsonb_build_object(
      'visitors', coalesce((select sum(visitors) from daily), 0),
      'pageviews', (select count(*) from pv),
      'quoteStarts', (select count(distinct visitor_id || day) from ev where type = 'quote_start'),
      'quoteSubmits', (select count(*) from ev where type = 'quote_submit')
    ),
    'previous', jsonb_build_object(
      'visitors', coalesce((select sum(c) from (
        select count(distinct visitor_id) c from prev group by day) d), 0),
      'pageviews', (select count(*) from prev where type = 'pageview'),
      'quoteStarts', (select count(distinct visitor_id || day) from prev where type = 'quote_start'),
      'quoteSubmits', (select count(*) from prev where type = 'quote_submit')
    ),
    'daily', coalesce((select jsonb_agg(jsonb_build_object(
        'day', day, 'visitors', visitors, 'pageviews', pageviews) order by day)
      from daily), '[]'::jsonb),
    'pages', coalesce((select jsonb_agg(r) from (
      select path as label, count(*) as value from pv
      group by path order by value desc limit 10) r), '[]'::jsonb),
    'sources', coalesce((select jsonb_agg(r) from (
      select source as label, count(distinct visitor_id || day) as value from pv
      group by source order by value desc limit 10) r), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(r) from (
      select coalesce(device, 'unknown') as label, count(distinct visitor_id || day) as value
      from pv group by 1 order by value desc) r), '[]'::jsonb),
    'browsers', coalesce((select jsonb_agg(r) from (
      select coalesce(browser, 'Other') as label, count(distinct visitor_id || day) as value
      from pv group by 1 order by value desc limit 10) r), '[]'::jsonb),
    'locations', coalesce((select jsonb_agg(r) from (
      select concat_ws(', ', region, country) as label, count(distinct visitor_id || day) as value
      from pv where country is not null
      group by 1 order by value desc limit 10) r), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

-- Distinct visitors with any event in the last five minutes.
create function public.site_live_visitors()
returns integer
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Not authorised' using errcode = '42501';
  end if;
  return (
    select count(distinct visitor_id)::integer from public.site_events
    where created_at >= now() - interval '5 minutes'
  );
end;
$$;

revoke execute on function public.site_stats(timestamptz, timestamptz) from public, anon;
revoke execute on function public.site_live_visitors() from public, anon;
grant execute on function public.site_stats(timestamptz, timestamptz) to authenticated;
grant execute on function public.site_live_visitors() to authenticated;

-- Optional retention, if pg_cron is enabled on the project:
--   select cron.schedule('site_events_retention', '0 3 * * *',
--     $$delete from public.site_events where created_at < now() - interval '13 months'$$);
