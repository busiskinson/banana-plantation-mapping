-- Core schema for the Banana Plantation Mapping System (spec §6.1, Plan 2a Task 1).
-- Extensions (applied first, separately, as "enable_extensions"):
--   create extension if not exists postgis with schema extensions;
--   create extension if not exists pgtap  with schema extensions;

-- ── Helpers ────────────────────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ── Profiles (one per auth user; role NULL = no portal access) ─────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role text check (role in ('agriculturist', 'admin')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.email));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Geography ──────────────────────────────────────────────────────────────
create table public.study_areas (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  geom extensions.geometry(MultiPolygon, 4326) not null,
  source text,
  license text
);
create index study_areas_geom_idx on public.study_areas using gist (geom);

create table public.barangays (
  id uuid primary key default gen_random_uuid(),
  psgc_code text not null unique,
  name text not null,
  study_area_id uuid not null references public.study_areas (id),
  geom extensions.geometry(MultiPolygon, 4326) not null,
  source text
);
create index barangays_geom_idx on public.barangays using gist (geom);

-- ── Data sources & datasets ────────────────────────────────────────────────
create table public.data_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  type text not null check (type in ('mao_survey', 'sentinel2_classification', 'field_gps', 'demo', 'other')),
  description text,
  citation text
);

create table public.datasets (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  data_source_id uuid references public.data_sources (id),
  original_file_path text,
  file_format text check (file_format in ('geojson', 'csv', 'shp_zip', 'kml', 'kmz')),
  status text not null default 'DRAFT'
    check (status in ('MOCK', 'DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'ARCHIVED')),
  revision_of uuid references public.datasets (id),
  uploaded_by uuid references public.profiles (id),
  submitted_at timestamptz,
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  review_reason text,
  is_published boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index datasets_status_idx on public.datasets (status);
create index datasets_uploaded_by_idx on public.datasets (uploaded_by);
create trigger datasets_updated_at before update on public.datasets
  for each row execute function public.set_updated_at();

-- ── Plantation areas ───────────────────────────────────────────────────────
create table public.plantation_areas (
  id uuid primary key default gen_random_uuid(),
  plantation_code text not null,
  dataset_id uuid not null references public.datasets (id) on delete cascade,
  barangay_id uuid not null references public.barangays (id),
  area_ha numeric(10, 2) not null check (area_ha > 0),
  geom extensions.geometry(MultiPolygon, 4326) not null check (extensions.ST_IsValid(geom)),
  date_collected date not null,
  status text not null
    check (status in ('MOCK', 'DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'ARCHIVED')),
  is_demo boolean not null default false,
  remarks text,
  attributes jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles (id),
  updated_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (dataset_id, plantation_code)
);
create index plantation_areas_geom_idx on public.plantation_areas using gist (geom);
create index plantation_areas_dataset_idx on public.plantation_areas (dataset_id);
create index plantation_areas_status_idx on public.plantation_areas (status);
create index plantation_areas_barangay_idx on public.plantation_areas (barangay_id);
create trigger plantation_areas_updated_at before update on public.plantation_areas
  for each row execute function public.set_updated_at();

-- ── Audit ──────────────────────────────────────────────────────────────────
create table public.approval_history (
  id uuid primary key default gen_random_uuid(),
  dataset_id uuid not null references public.datasets (id) on delete cascade,
  decision text not null check (decision in ('APPROVED', 'REJECTED')),
  reason text,
  decided_by uuid references public.profiles (id),
  self_review boolean not null,
  decided_at timestamptz not null default now()
);
create index approval_history_dataset_idx on public.approval_history (dataset_id);

create table public.activity_logs (
  id bigserial primary key,
  actor uuid,
  action text not null,
  entity_type text,
  entity_id uuid,
  details jsonb,
  created_at timestamptz not null default now()
);
create index activity_logs_created_idx on public.activity_logs (created_at desc);

-- ── Settings ───────────────────────────────────────────────────────────────
create table public.app_settings (
  key text primary key,
  value jsonb not null
);
insert into public.app_settings (key, value) values ('show_demo_data', 'false'::jsonb);

insert into public.data_sources (name, type, description) values
  ('MAO field survey', 'mao_survey', 'Plantation boundaries surveyed by the Municipal Agriculture Office.'),
  ('Sentinel-2 classification', 'sentinel2_classification', 'Validated banana classification derived from Sentinel-2 imagery.'),
  ('Field GPS', 'field_gps', 'Boundaries recorded on site with GPS.'),
  ('Demonstration data', 'demo', 'Generated sample data for system demonstration. Not actual plantations.');
