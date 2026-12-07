-- XtraReply — Supabase PostgreSQL + Realtime Schema
-- Run this entire script in your Supabase Project -> SQL Editor -> New Query

create extension if not exists "pgcrypto";

-- 1. Categories table
create table if not exists public.categories (
  id text primary key,
  name text not null unique,
  color text not null default 'indigo',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 2. Templates table (with Edit History jsonb column)
create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  shortcode text not null default '',
  category_id text not null references public.categories(id) on update cascade,
  body_hinglish text not null default '',
  body_english text not null default '',
  tags text[] not null default '{}',
  is_pinned boolean not null default false,
  is_verified boolean not null default false,
  usage_count integer not null default 0,
  status text not null default 'active' check (status in ('active', 'archived')),
  created_by text not null default 'Team Lead',
  updated_by text not null default 'Team Lead',
  history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.templates
  add column if not exists history jsonb not null default '[]'::jsonb;

create index if not exists idx_templates_status on public.templates(status);
create index if not exists idx_templates_category on public.templates(category_id);
create index if not exists idx_templates_updated_at on public.templates(updated_at desc);

-- 3. Search Misses table (helps Team Leads spot missing templates)
create table if not exists public.search_misses (
  id uuid primary key default gen_random_uuid(),
  query text not null,
  searched_by text not null default 'Agent',
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

-- 4. Live Team Notices table (Team Lead -> All Agents Alert Strip)
create table if not exists public.team_notices (
  id text primary key,
  message text not null default '',
  tone text not null default 'info' check (tone in ('info', 'warning', 'promo')),
  active boolean not null default false,
  updated_by text not null default 'Team Lead',
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security (Team Workspace Mode)
alter table public.categories enable row level security;
alter table public.templates enable row level security;
alter table public.search_misses enable row level security;
alter table public.team_notices enable row level security;

-- Grant API role privileges (required when auto-grant is disabled on new Supabase projects)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.categories, public.templates, public.search_misses, public.team_notices to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

drop policy if exists "Workspace read categories" on public.categories;
create policy "Workspace read categories" on public.categories for select using (true);
drop policy if exists "Workspace write categories" on public.categories;
create policy "Workspace write categories" on public.categories for all using (true) with check (true);

drop policy if exists "Workspace read templates" on public.templates;
create policy "Workspace read templates" on public.templates for select using (true);
drop policy if exists "Workspace write templates" on public.templates;
create policy "Workspace write templates" on public.templates for all using (true) with check (true);

drop policy if exists "Workspace read misses" on public.search_misses;
create policy "Workspace read misses" on public.search_misses for select using (true);
drop policy if exists "Workspace write misses" on public.search_misses;
create policy "Workspace write misses" on public.search_misses for all using (true) with check (true);

drop policy if exists "Workspace read notices" on public.team_notices;
create policy "Workspace read notices" on public.team_notices for select using (true);
drop policy if exists "Workspace write notices" on public.team_notices;
create policy "Workspace write notices" on public.team_notices for all using (true) with check (true);

-- Enable Realtime broadcasts on all workspace tables
alter publication supabase_realtime add table public.categories;
alter publication supabase_realtime add table public.templates;
alter publication supabase_realtime add table public.search_misses;
alter publication supabase_realtime add table public.team_notices;
