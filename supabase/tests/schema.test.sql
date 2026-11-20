-- pgTAP schema tests. Paste into the Supabase SQL editor (or run via execute_sql).
-- All assertions are returned by ONE select so every result is visible; the transaction rolls back.
begin;
select plan(17);

select t from (values
  (has_table('public', 'profiles', 'profiles exists')),
  (has_table('public', 'study_areas', 'study_areas exists')),
  (has_table('public', 'barangays', 'barangays exists')),
  (has_table('public', 'data_sources', 'data_sources exists')),
  (has_table('public', 'datasets', 'datasets exists')),
  (has_table('public', 'plantation_areas', 'plantation_areas exists')),
  (has_table('public', 'approval_history', 'approval_history exists')),
  (has_table('public', 'activity_logs', 'activity_logs exists')),
  (has_table('public', 'app_settings', 'app_settings exists')),
  (col_type_is('public', 'plantation_areas', 'geom', 'extensions', 'geometry(MultiPolygon,4326)', 'plantation geometry is MultiPolygon 4326')),
  (col_is_null('public', 'profiles', 'role', 'role may be NULL (no portal access yet)')),
  (col_has_check('public', 'datasets', 'status', 'dataset status is constrained')),
  (results_eq('select count(*)::int from public.barangays', array[19], '19 official barangays seeded')),
  (results_eq('select count(*)::int from public.study_areas where name = ''Guindulman''', array[1], 'Guindulman study area seeded')),
  (results_eq('select value from public.app_settings where key = ''show_demo_data''', $$values ('false'::jsonb)$$, 'demo data hidden from public by default')),
  (results_eq('select count(*)::int from public.data_sources', array[4], '4 data sources seeded')),
  -- A self-intersecting "bow-tie" polygon must be refused (check_violation 23514).
  (throws_ok(
    $$with d as (insert into public.datasets (name, status) values ('tmp', 'DRAFT') returning id)
      insert into public.plantation_areas (plantation_code, dataset_id, barangay_id, area_ha, geom, date_collected, status)
      select 'BAD', d.id, (select id from public.barangays limit 1), 1,
             ST_Multi(ST_GeomFromText('POLYGON((124.80 9.76, 124.81 9.77, 124.81 9.76, 124.80 9.77, 124.80 9.76))', 4326)),
             current_date, 'DRAFT'
      from d$$,
    '23514', null, 'invalid geometry is rejected by a check constraint'))
) as x(t)
union all
select * from finish();

rollback;
