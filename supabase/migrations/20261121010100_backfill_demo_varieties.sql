-- Give the DEMO records already in the database a banana variety, matching the demo upload files
-- (by plantation code), so they are coloured on the map. Only demo datasets, and only records
-- whose variety is blank, are changed. Real records are never modified. Safe to re-run.
update public.plantation_areas p
   set attributes = coalesce(p.attributes, '{}'::jsonb) || jsonb_build_object('variety', m.variety)
  from (values
    ('DEMO-U01', 'Lakatan'), ('DEMO-U02', 'Saba (Cardaba)'), ('DEMO-U03', 'Latundan'),
    ('DEMO-B01', 'Cavendish'), ('DEMO-B02', 'Lakatan'), ('DEMO-B03', 'Saba (Cardaba)'), ('DEMO-B04', 'Latundan')
  ) as m(code, variety), public.datasets d
 where d.id = p.dataset_id
   and d.is_demo
   and p.plantation_code = m.code
   and coalesce(btrim(p.attributes->>'variety'), '') = '';
