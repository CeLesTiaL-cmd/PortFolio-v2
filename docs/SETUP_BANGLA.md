# Setup Guide (Banglish): Supabase account theke deploy porjonto, A to Z

Ei guide-e kono code likhte hobe na. Sob step ekta ekta kore follow korun.
Supabase **na** boshale-o website kaj korbe (original content dekhabe); Supabase connect korle **admin dashboard** theke content edit korte parben.

---
## PART 1 — Supabase account ar project (free)

1. Browser-e jan **https://supabase.com** → **Start your project** → **Sign in with GitHub** (shobcheye shohoj).
2. **New project** click korun.
   - **Organization:** apnar default org.
   - **Name:** `anik-portfolio`
   - **Database Password:** ekta shokto password dik, *Generate* chaipe kothao save kore rakhun (password manager / notes).
   - **Region:** `Southeast Asia (Singapore)` (Bangladesh-er kachhe).
   - **Create new project** → 1-2 minute opekkha korun.
3. Project ready hole **Project Settings (gear) → API** page-e jan. Ekhane duita jinis copy kore rakhun:
   - **Project URL** (`https://xxxxx.supabase.co`)
   - **anon / publishable key** (`anon public` ba `sb_publishable_...`)
   - ⚠️ **`service_role` / `secret` key KOKHONO copy-paste korben na, kothao boshaben na.** Shudhu URL + anon key lagbe.

## PART 2 — Database toiri (SQL)

1. Supabase left menu → **SQL Editor** → **New query**.
2. Ei project-er `supabase/migrations/0001_schema.sql` file-ta open kore **puro content copy → paste → Run** (neeche-dike green "Success").
3. Ekdom ekhabei `0002_rls.sql` (security rules) → Run.
4. Tarpor `0003_storage.sql` (image bucket) → Run.
5. Shesh-e **`0005_notes.sql`** (Notes/blog-er table) → Run. (`0004` ekhon na, oita Part 3-e korben.)

## PART 3 — Nijeke Admin banano

1. Left menu → **Authentication → Users → Add user → Create new user**.
   - Email: apnar email, Password: shokto password. **Auto Confirm User** tick din. → Create.
2. **Authentication → Sign In / Providers** (ba Settings) e giye **"Allow new users to sign up"** **OFF** kore dik (jate onno keu account na khule).
3. **SQL Editor → New query**: `0004_make_admin.sql.example` file-er content paste korun, `YOUR_EMAIL_HERE` er jaygay apnar email boshan → Run. Eta apnake admin banay. (Onno keu account khulleo admin hobe na, karon database-e RLS ache.)

## PART 4 — Local computer-e chalano

Dorkar: **Node.js 20+** (https://nodejs.org → LTS), **Git**.

```bash
cd PortFolio-main          # project folder
npm install
cp .env.example .env       # Windows: copy .env.example .env
```
`.env` file open kore Part 1-er URL ar anon key boshan:
```
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ... (ba sb_publishable_...)
```
```bash
npm run dev
```
Browser-e **http://localhost:5173** (website) ar **http://localhost:5173/admin.html** (admin).

## PART 5 — Prothombar admin use

1. `/admin.html` e Part 3-er email/password diye Sign in.
2. Left menu → **Import starter content** → button click. Eta apnar ager portfolio-r shob content (projects, skills, education, achievements, story) database-e dhukiye dey.
3. **Notes (blog)** menu theke notun note likhte paren (Markdown: `## heading`, `**bold**`, `- list`). Published tick dile website-er Notes page-e dekhabe.
4. Ekhon **Projects** e giye kono project edit korun → Save. Website refresh korle (ekbar-e dekha jay; cache thakle ek-duibar refresh) update dekhben.
4. Image upload: project edit page-e *Cover image → Choose file* (max 5MB, JPG/PNG/WebP/GIF).
5. Draft/Published: list-er pill-e click korle toggle hoy. **Draft** content website-e dekha jay na.

## PART 6 — Build ar test

```bash
npm run build          # dist/ folder toiri
npm run preview        # production version local-e dekhen
```
Automated test (optional): `npm run build`, tarpor `python3 tests/e2e.py` (Playwright dorkar: `pip install playwright && playwright install chromium`).

## PART 7 — Deploy (NOTUN alada repo, apnar purano site/domain-e hat dibo na)

Purano repo (anik.is-a.dev) jemon ache temni thakbe. Notun version alada repo-te:

1. https://github.com/new → naam `PortFolio-v2`, **Public**, kono README/gitignore tick dibenna → Create.
2. VS Code terminal-e (project folder-e):
```
git add -A
git commit -m "Portfolio v2"
git branch -M main
git remote add origin https://github.com/CeLesTiaL-cmd/PortFolio-v2.git
git push -u origin main
```
3. Repo → **Settings → Pages → Source: GitHub Actions**.
4. Repo → **Settings → Secrets and variables → Actions → Secrets** e duita secret: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
5. **Actions** tab-e "Deploy to GitHub Pages" shobuj hole site: `https://celestial-cmd.github.io/PortFolio-v2/` (admin: `.../admin.html`).
6. Supabase → Authentication → URL Configuration → Site URL = oi notun address.

Ei repo-te **kono CNAME file nei**, tai `anik.is-a.dev` kokhono ei repo-ke chhuye na.

### Pore notun version-ta main domain-e nite chaile
1. Purano repo → Settings → Pages → Custom domain faka kore Save, ar oi repo-r `CNAME` file delete.
2. Notun repo-te `public/CNAME` file banan, vitore shudhu `anik.is-a.dev`. Push.
3. Notun repo → Settings → Pages → Custom domain = `anik.is-a.dev` → Save → Enforce HTTPS.
4. Notun repo → Settings → Secrets and variables → Actions → **Variables** → `VITE_SITE_URL` = `https://anik.is-a.dev` (SEO/share image-er jonno).
5. Supabase Site URL = `https://anik.is-a.dev`.

## Security checklist
- [ ] Shudhu anon key frontend-e. `service_role` kothao nei.
- [ ] Sign-ups OFF.
- [ ] Shudhu apnar user `admin_users` e.
- [ ] RLS 0002 run kora (Table Editor e shob table-e "RLS enabled" dekhbe).

## Somoshya hole
| Lakkhon | Karon / Somadhan |
|---|---|
| Admin login-e "not an administrator" | Part 3 step 3 (SQL) run hoyni / bhul email |
| Login-e "relation does not exist" | Part 2 SQL gulo run hoyni |
| Website-e purano content | Browser cache: hard refresh; Supabase-e table empty hole seed content dekhay |
| Image upload fail | 5MB-er beshi, ba `0003_storage.sql` run hoyni |
| Contact form kaj kore na | Admin → Website settings → Formspree endpoint check |
