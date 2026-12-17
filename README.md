# Anik Biswas — Portfolio

Engineering-notebook design (graph paper, margin notes, index tabs) + cinematic first-visit story + Supabase-backed admin dashboard (projects, notes/blog, story, profile...).
Vanilla JS (ES modules) · Vite · GSAP/ScrollTrigger (story only, lazy-loaded) · Supabase (optional).

- **Setup A→Z (Banglish):** [docs/SETUP_BANGLA.md](docs/SETUP_BANGLA.md)
- `npm install && npm run dev` → site `localhost:5173`, admin `localhost:5173/admin.html`
- `npm run build` → `dist/` (static, any host). Deploy: `.github/workflows/deploy.yml` (GitHub Pages, own repo, no custom domain claimed).
- Original single-file site is preserved in `legacy/`.

## Structure
```
src/lib/       config, content (seed + Supabase REST, cached), i18n (EN/বাংলা), theme, icons, fx
src/story/     cinematic story (8 chapters, GSAP matchMedia: desktop pinned / mobile light / reduced-motion)
src/site/      normal portfolio views + contact form
src/admin/     schema-driven CMS dashboard (supabase-js, auth, CRUD, uploads, reorder, import)
src/data/      seed.json (your original content), icons.json
supabase/migrations/  schema, RLS, storage, admin bootstrap
tests/         Playwright e2e (site) + mock-Supabase admin test
```
Content falls back to `src/data/seed.json` per section if Supabase is unconfigured, offline, or a table is empty.
