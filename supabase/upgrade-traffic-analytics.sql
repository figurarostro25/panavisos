-- PanAvisos private traffic analytics. Run before deploying the application.
create table if not exists public.site_traffic_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  session_id uuid not null,
  kind text not null check (kind in ('page_view','whatsapp_click')),
  path text not null check (char_length(path) <= 220),
  listing_slug text check (char_length(listing_slug) <= 200),
  source text not null check (source in ('directo','facebook','instagram','google','whatsapp','otro')),
  device text not null check (device in ('movil','tablet','computadora','otro')),
  country text not null check (country ~ '^[A-Z]{2}$' or country = 'XX')
);
create index if not exists site_traffic_events_created_idx on public.site_traffic_events(created_at);
alter table public.site_traffic_events enable row level security;
revoke all on public.site_traffic_events from public, anon, authenticated;
grant select, insert on public.site_traffic_events to service_role;
grant usage, select on sequence public.site_traffic_events_id_seq to service_role;

create or replace function public.panavisos_traffic_summary(p_days integer)
returns jsonb language sql stable security invoker set search_path = ''
as $$
  with bounds as (
    select (now() at time zone 'America/Panama')::date as today,
      greatest(1,least(coalesce(p_days,7),90)) as n
  ), events as materialized (
    select e.*, (e.created_at at time zone 'America/Panama')::date as local_day
    from public.site_traffic_events e cross join bounds b
    where e.created_at >= ((b.today - (b.n - 1))::timestamp at time zone 'America/Panama')
      and e.created_at < ((b.today + 1)::timestamp at time zone 'America/Panama')
  ), days as (
    select d::date as day from bounds b,
    lateral generate_series((b.today - (b.n-1))::timestamp,b.today::timestamp,interval '1 day') d
  ), daily as (
    select d.day, count(e.id) filter (where e.kind='page_view') as views,
      count(e.id) filter (where e.kind='whatsapp_click') as clicks
    from days d left join events e on e.local_day=d.day group by d.day
  ), sources as (
    select source as name, count(*) as views from events where kind='page_view'
    group by source order by views desc
  ), devices as (
    select device as name, count(*) as views from events where kind='page_view'
    group by device order by views desc
  ), countries as (
    select country as name, count(*) as views from events where kind='page_view'
    group by country order by views desc limit 20
  ), pages as (
    select path as name, count(*) as views from events where kind='page_view'
    group by path order by views desc limit 20
  ), listings as (
    select e.listing_slug as slug, coalesce(max(l.title),e.listing_slug) as title,
      count(*) filter (where e.kind='page_view') as views,
      count(*) filter (where e.kind='whatsapp_click') as clicks
    from events e left join public.listings l on l.slug=e.listing_slug
    where e.listing_slug is not null group by e.listing_slug
    order by views desc, clicks desc limit 20
  )
  select jsonb_build_object(
    'views',(select count(*) from events where kind='page_view'),
    'sessions',(select count(distinct session_id) from events where kind='page_view'),
    'clicks',(select count(*) from events where kind='whatsapp_click'),
    'daily',coalesce((select jsonb_agg(to_jsonb(daily) order by day) from daily),'[]'::jsonb),
    'sources',coalesce((select jsonb_agg(to_jsonb(sources) order by views desc) from sources),'[]'::jsonb),
    'devices',coalesce((select jsonb_agg(to_jsonb(devices) order by views desc) from devices),'[]'::jsonb),
    'countries',coalesce((select jsonb_agg(to_jsonb(countries) order by views desc) from countries),'[]'::jsonb),
    'pages',coalesce((select jsonb_agg(to_jsonb(pages) order by views desc) from pages),'[]'::jsonb),
    'listings',coalesce((select jsonb_agg(to_jsonb(listings) order by views desc, clicks desc) from listings),'[]'::jsonb)
  );
$$;
revoke all on function public.panavisos_traffic_summary(integer) from public, anon, authenticated;
grant execute on function public.panavisos_traffic_summary(integer) to service_role;
