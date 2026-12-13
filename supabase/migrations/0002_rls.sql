-- =====================================================================
-- 0002_rls.sql : Row Level Security
-- Public (anon) visitors: may only READ published content.
-- Admins (listed in admin_users): may do everything.
-- Nobody can write without being an admin. There is no public sign-up path to admin.
-- =====================================================================
alter table public.admin_users      enable row level security;
alter table public.profile          enable row level security;
alter table public.site_settings    enable row level security;
alter table public.social_links     enable row level security;
alter table public.skill_categories enable row level security;
alter table public.skills           enable row level security;
alter table public.projects         enable row level security;
alter table public.project_images  enable row level security;
alter table public.education        enable row level security;
alter table public.achievements     enable row level security;
alter table public.story_chapters   enable row level security;

-- admin_users: a signed-in user can only see their own row (so the dashboard can check access).
drop policy if exists "admin_users self read" on public.admin_users;
create policy "admin_users self read" on public.admin_users
  for select to authenticated using (user_id = auth.uid());
-- (no insert/update/delete policy => only the SQL editor / service role can change admins)

-- Tables that are always public
do $$
declare t text;
begin
  foreach t in array array['profile','site_settings']
  loop
    execute format('drop policy if exists "public read" on public.%I', t);
    execute format('create policy "public read" on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

-- Tables with a "published" flag
do $$
declare t text;
begin
  foreach t in array array['social_links','skill_categories','skills','projects','education','achievements']
  loop
    execute format('drop policy if exists "public read published" on public.%I', t);
    execute format('create policy "public read published" on public.%I for select to anon, authenticated using (published)', t);
  end loop;
end $$;

drop policy if exists "public read enabled" on public.story_chapters;
create policy "public read enabled" on public.story_chapters
  for select to anon, authenticated using (enabled);

drop policy if exists "public read images of published" on public.project_images;
create policy "public read images of published" on public.project_images
  for select to anon, authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and p.published));

-- Admin full access on every content table
do $$
declare t text;
begin
  foreach t in array array['profile','site_settings','social_links','skill_categories','skills','projects','project_images','education','achievements','story_chapters']
  loop
    execute format('drop policy if exists "admin all" on public.%I', t);
    execute format('create policy "admin all" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;
