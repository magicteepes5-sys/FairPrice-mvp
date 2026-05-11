-- FairPrice Marrakech MVP schema (PostgreSQL / Supabase)

create table if not exists routes (
  id bigserial primary key,
  city text not null default 'Marrakech',
  from_label text not null,
  to_label text not null,
  canonical_key text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists fare_quotes (
  id bigserial primary key,
  route_id bigint not null references routes(id) on delete cascade,
  time_band text not null check (time_band in ('day','night')),
  fare_min numeric(10,2) not null,
  fare_fair numeric(10,2) not null,
  fare_max numeric(10,2) not null,
  sample_count integer not null default 0,
  confidence text not null check (confidence in ('low','medium','high')),
  source_type text not null default 'seed',
  last_updated timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique(route_id, time_band)
);

create table if not exists fare_feedback (
  id bigserial primary key,
  route_id bigint not null references routes(id) on delete cascade,
  paid_amount numeric(10,2) not null,
  time_band text not null check (time_band in ('day','night')),
  language text not null default 'en',
  created_at timestamptz not null default now()
);

create index if not exists idx_routes_city_active on routes(city, active);
create index if not exists idx_fare_quotes_route_band on fare_quotes(route_id, time_band);
create index if not exists idx_feedback_route_created on fare_feedback(route_id, created_at desc);
