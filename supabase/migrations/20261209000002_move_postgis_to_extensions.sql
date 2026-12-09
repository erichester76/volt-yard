-- 20261209000002_move_postgis_to_extensions.sql
-- PostGIS in public leaves spatial_ref_sys exposed to the Data API without RLS.
-- supabase_admin owns that table, so this role cannot enable RLS or revoke the
-- grants. PostGIS does not support ALTER EXTENSION ... SET SCHEMA. There are no
-- geometry or geography columns, so drop and recreate it in extensions, which
-- the Data API does not expose. CASCADE removes shops_coordinates_idx; the
-- directory RPCs survive and need extensions on their search_path.

do $$
declare
  postgis_schema text;
begin
  select extnamespace::regnamespace::text into postgis_schema
  from pg_extension where extname = 'postgis';

  if postgis_schema is null then
    execute 'create extension postgis with schema extensions version ''3.3.7''';
  elsif postgis_schema = 'public' then
    create temp table spatial_ref_sys_backup on commit drop as table public.spatial_ref_sys;
    drop extension postgis cascade;
    execute 'create extension postgis with schema extensions version ''3.3.7''';
    insert into extensions.spatial_ref_sys
    select * from spatial_ref_sys_backup
    on conflict (srid) do nothing;
  elsif postgis_schema <> 'extensions' then
    raise exception 'postgis is in unexpected schema %', postgis_schema;
  end if;

  execute 'set local search_path = public, extensions';
  execute $idx$
    create index if not exists shops_coordinates_idx on public.shops using gist
      (st_setsrid(st_makepoint(longitude, latitude), 4326))
      where is_published and latitude is not null
  $idx$;
end $$;

alter function public.nearby_shops(double precision, double precision, integer, text, text, integer, uuid, uuid, integer, integer)
  set search_path = public, extensions;
alter function public.shops_by_location(text, text, text, integer, uuid, uuid, integer, integer)
  set search_path = public, extensions;

notify pgrst, 'reload schema';
