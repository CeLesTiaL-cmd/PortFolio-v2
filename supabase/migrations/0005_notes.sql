-- =====================================================================
-- 0005_notes.sql : "Notes" (blog) for the Engineering-Notebook design
-- Run once in Supabase SQL Editor (after 0001-0004).
-- =====================================================================
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]+$'),
  title jsonb not null default '{"en":"","bn":""}',
  excerpt jsonb not null default '{"en":"","bn":""}',
  body jsonb not null default '{"en":"","bn":""}',
  tags text[] not null default '{}',
  cover text,
  published_at timestamptz not null default now(),
  sort_order int not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists trg_touch on public.notes;
create trigger trg_touch before update on public.notes for each row execute function public.touch_updated_at();
create index if not exists idx_notes_pub on public.notes(published, published_at desc);

alter table public.notes enable row level security;
drop policy if exists "public read published" on public.notes;
create policy "public read published" on public.notes for select to anon, authenticated using (published);
drop policy if exists "admin all" on public.notes;
create policy "admin all" on public.notes for all to authenticated using (public.is_admin()) with check (public.is_admin());
