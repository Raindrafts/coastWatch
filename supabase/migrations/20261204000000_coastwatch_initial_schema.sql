-- CoastWatch initial schema (applied to Supabase project "coastwatch").
-- Re-run in a fresh project via the Supabase SQL editor to recreate the backend.

-- Citizen hazard reports: first-class columns so they are easy to browse in the Supabase table editor
create table public.reports (
  id text primary key,
  public_id text not null unique,
  title text not null,
  description text not null,
  hazard_type text not null,
  reported_severity text not null default 'medium',
  status text not null default 'pending_review',
  latitude double precision,
  longitude double precision,
  place_name text,
  event_time timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  source text not null default 'citizen',
  evidence jsonb not null default '[]'::jsonb,
  ai_analysis jsonb,
  review jsonb,
  incident_id text,
  extra jsonb not null default '{}'::jsonb
);
create index reports_created_at_idx on public.reports (created_at desc);

-- Supporting collections stored as JSON documents
create table public.incidents (id text primary key, sort_key text not null, data jsonb not null);
create table public.social_posts (id text primary key, sort_key text not null, data jsonb not null);
create table public.notifications (id text primary key, sort_key text not null, data jsonb not null);
create table public.audit_events (id text primary key, sort_key text not null, data jsonb not null);
create table public.csv_previews (id text primary key, sort_key text not null, data jsonb not null);

-- Row Level Security: the demo API (server-side) may read, insert and update; nothing may delete.
do $$
declare t text;
begin
  foreach t in array array['reports','incidents','social_posts','notifications','audit_events','csv_previews'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "demo read" on public.%I for select to anon, authenticated using (true)', t);
    execute format('create policy "demo insert" on public.%I for insert to anon, authenticated with check (true)', t);
    execute format('create policy "demo update" on public.%I for update to anon, authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- Public bucket for evidence photos (5 MB, images only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidence', 'evidence', true, 5242880, array['image/jpeg','image/png','image/webp']);

create policy "demo evidence upload" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'evidence');
