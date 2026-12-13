-- =====================================================================
-- 0001_schema.sql : tables for Anik Biswas portfolio CMS
-- Run once in Supabase Dashboard -> SQL Editor.
-- All user-facing text is bilingual and stored as jsonb: {"en": "...", "bn": "..."}
-- =====================================================================
create extension if not exists pgcrypto;

-- ---------- helper: updated_at trigger ----------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------- admin allow-list ----------
-- Only users listed here are administrators. Rows are added manually (see 0004).
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- singleton tables ----------
create table if not exists public.profile (
  id int primary key default 1 check (id = 1),
  name text not null default 'Anik Biswas',
  location text,
  portrait text,
  roles jsonb not null default '{"en":[],"bn":[]}',
  kicker jsonb not null default '{"en":"","bn":""}',
  intro jsonb not null default '{"en":[],"bn":[]}',
  about jsonb not null default '{"en":"","bn":""}',
  facts jsonb not null default '[]',
  story jsonb not null default '{"en":[],"bn":[]}',
  interests jsonb not null default '{"en":[],"bn":[]}',
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default 'null',
  updated_at timestamptz not null default now()
);

-- ---------- list tables ----------
create table if not exists public.social_links (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  icon text not null,
  url text not null check (url ~* '^https?://'),
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.skill_categories (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  name jsonb not null default '{"en":"","bn":""}',
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.skill_categories(id) on delete cascade,
  name text not null,
  icon text,
  url text check (url is null or url ~* '^https?://'),
  is_new boolean not null default false,
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]+$'),
  kind text not null default 'main' check (kind in ('main','other')),
  name text not null,
  summary jsonb not null default '{"en":"","bn":""}',
  description jsonb not null default '{"en":"","bn":""}',
  purpose jsonb not null default '{"en":"","bn":""}',
  contribution jsonb not null default '{"en":"","bn":""}',
  highlights jsonb not null default '{"en":[],"bn":[]}',
  tech text[] not null default '{}',
  status text not null default 'live' check (status in ('live','ongoing','completed','archived')),
  live_url text check (live_url is null or live_url ~* '^https?://'),
  github_url text check (github_url is null or github_url ~* '^https?://'),
  cover text,
  featured boolean not null default false,
  sort_order int not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  path text not null,
  caption jsonb not null default '{"en":"","bn":""}',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.education (
  id uuid primary key default gen_random_uuid(),
  code text,
  logo text,
  period jsonb not null default '{"en":"","bn":""}',
  level jsonb not null default '{"en":"","bn":""}',
  institution jsonb not null default '{"en":"","bn":""}',
  description jsonb not null default '{"en":"","bn":""}',
  result jsonb not null default '{"en":"","bn":""}',
  courses jsonb not null default '{"en":[],"bn":[]}',
  certificate text,
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  period text not null,
  title jsonb not null default '{"en":"","bn":""}',
  details jsonb not null default '{"en":[],"bn":[]}',
  certificate text,
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.story_chapters (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  title jsonb not null default '{"en":"","bn":""}',
  body jsonb not null default '{"en":"","bn":""}',
  image text,
  sort_order int not null default 0,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- updated_at triggers ----------
do $$
declare t text;
begin
  foreach t in array array['profile','site_settings','social_links','skill_categories','skills','projects','education','achievements','story_chapters']
  loop
    execute format('drop trigger if exists trg_touch on public.%I', t);
    execute format('create trigger trg_touch before update on public.%I for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

create index if not exists idx_skills_cat on public.skills(category_id, sort_order);
create index if not exists idx_projects_order on public.projects(sort_order);
create index if not exists idx_project_images_proj on public.project_images(project_id, sort_order);
