-- Seed import for FairPrice Marrakech MVP
-- Run in Supabase SQL Editor after schema.sql

-- 1) routes
insert into routes (city, from_label, to_label, canonical_key, active)
select
  'Marrakech' as city,
  trim(from_label) as from_label,
  trim(to_label) as to_label,
  trim(canonical_key) as canonical_key,
  true as active
from (
  values
    ('Marrakech Airport (RAK)','Jemaa el-Fna','marrakech-airport-rak__jemaa-el-fna'),
    ('Marrakech Airport (RAK)','Gueliz','marrakech-airport-rak__gueliz'),
    ('Marrakech Airport (RAK)','Hivernage','marrakech-airport-rak__hivernage'),
    ('Marrakech Train Station','Jemaa el-Fna','marrakech-train-station__jemaa-el-fna'),
    ('Gueliz','Jemaa el-Fna','gueliz__jemaa-el-fna'),
    ('Hivernage','Jemaa el-Fna','hivernage__jemaa-el-fna'),
    ('Medina','Majorelle Garden','medina__majorelle-garden'),
    ('Palmeraie','Jemaa el-Fna','palmeraie__jemaa-el-fna')
) as v(from_label,to_label,canonical_key)
on conflict (canonical_key) do update
set from_label = excluded.from_label,
    to_label = excluded.to_label,
    city = excluded.city,
    active = excluded.active;

-- 2) fare quotes
with q as (
  select * from (
    values
      ('marrakech-airport-rak__jemaa-el-fna','day',80,110,150,22,'medium','seed','2026-05-09T12:00:00Z'::timestamptz),
      ('marrakech-airport-rak__jemaa-el-fna','night',100,130,180,14,'medium','seed','2026-05-09T12:00:00Z'::timestamptz),
      ('marrakech-airport-rak__gueliz','day',70,95,130,18,'medium','seed','2026-05-09T12:00:00Z'::timestamptz),
      ('marrakech-airport-rak__gueliz','night',90,115,160,11,'medium','seed','2026-05-09T12:00:00Z'::timestamptz),
      ('marrakech-airport-rak__hivernage','day',75,100,140,13,'medium','seed','2026-05-09T12:00:00Z'::timestamptz),
      ('marrakech-airport-rak__hivernage','night',95,120,170,9,'low','seed','2026-05-09T12:00:00Z'::timestamptz),
      ('marrakech-train-station__jemaa-el-fna','day',25,40,60,26,'medium','seed','2026-05-09T12:00:00Z'::timestamptz),
      ('marrakech-train-station__jemaa-el-fna','night',35,50,75,15,'medium','seed','2026-05-09T12:00:00Z'::timestamptz),
      ('gueliz__jemaa-el-fna','day',20,35,55,31,'high','seed','2026-05-09T12:00:00Z'::timestamptz),
      ('gueliz__jemaa-el-fna','night',30,45,65,19,'medium','seed','2026-05-09T12:00:00Z'::timestamptz),
      ('hivernage__jemaa-el-fna','day',20,35,55,17,'medium','seed','2026-05-09T12:00:00Z'::timestamptz),
      ('hivernage__jemaa-el-fna','night',30,45,65,10,'medium','seed','2026-05-09T12:00:00Z'::timestamptz),
      ('medina__majorelle-garden','day',25,40,60,16,'medium','seed','2026-05-09T12:00:00Z'::timestamptz),
      ('medina__majorelle-garden','night',35,50,75,8,'low','seed','2026-05-09T12:00:00Z'::timestamptz),
      ('palmeraie__jemaa-el-fna','day',60,85,120,7,'low','seed','2026-05-09T12:00:00Z'::timestamptz),
      ('palmeraie__jemaa-el-fna','night',80,110,150,6,'low','seed','2026-05-09T12:00:00Z'::timestamptz)
  ) as t(canonical_key,time_band,fare_min,fare_fair,fare_max,sample_count,confidence,source_type,last_updated)
)
insert into fare_quotes (route_id, time_band, fare_min, fare_fair, fare_max, sample_count, confidence, source_type, last_updated)
select r.id, q.time_band, q.fare_min, q.fare_fair, q.fare_max, q.sample_count, q.confidence, q.source_type, q.last_updated
from q
join routes r on r.canonical_key = q.canonical_key
on conflict (route_id, time_band) do update
set fare_min = excluded.fare_min,
    fare_fair = excluded.fare_fair,
    fare_max = excluded.fare_max,
    sample_count = excluded.sample_count,
    confidence = excluded.confidence,
    source_type = excluded.source_type,
    last_updated = excluded.last_updated;
