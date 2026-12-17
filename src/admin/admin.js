/**
 * Admin dashboard. Talks to Supabase with the PUBLIC anon key + the signed-in admin's session.
 * Security is enforced by Row Level Security in the database (see supabase/migrations/0002_rls.sql):
 * even if someone edits this file in their browser, the database refuses writes unless auth.uid() is in admin_users.
 */
import '../styles/base.css';
import '../styles/admin.css';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_KEY, hasSupabase } from '../lib/config.js';
import { mediaUrl, SEED } from '../lib/content.js';
import { ENTITIES, PROFILE_FIELDS, SETTINGS_FIELDS } from './schema.js';
import { h, toast, buildForm } from './ui.js';

const root = document.getElementById('admin-root');
const sb = hasSupabase ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }) : null;
let user = null;
let cats = [];

const MAX = 5 * 1024 * 1024;
const IMG = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/* ------------------------------------------------------------------ helpers */
const err = (e) => toast(e?.message || String(e), true);
async function q(p) { const { data, error } = await p; if (error) throw error; return data; }

async function upload(file, folder, allowPdf) {
  const okTypes = allowPdf ? [...IMG, 'application/pdf'] : IMG;
  if (!okTypes.includes(file.type)) throw new Error('Unsupported file type. Use JPG, PNG, WebP or GIF' + (allowPdf ? ' (or PDF).' : '.'));
  if (file.size > MAX) throw new Error('File is larger than 5 MB.');
  const ext = file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'bin';
  const base = file.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'file';
  const path = `${folder}/${Date.now()}-${base}.${ext}`;
  const { error } = await sb.storage.from('media').upload(path, file, { contentType: file.type, cacheControl: '31536000', upsert: false });
  if (error) throw error;
  return path;
}
const ctx = () => ({ categories: cats, mediaUrl, upload, catName: (id) => cats.find((c) => c.id === id)?.name?.en || '—' });

/* ------------------------------------------------------------------ boot / auth */
async function boot() {
  if (!sb) return renderNoConfig();
  const { data } = await sb.auth.getSession();
  if (data.session) return enter(data.session.user);
  renderLogin();
  sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') renderLogin(); });
}

function renderNoConfig() {
  root.replaceChildren(h('main', { class: 'center' }, h('div', { class: 'card' },
    h('h1', {}, 'Supabase is not configured'),
    h('p', {}, 'Create a .env file with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see .env.example and docs/SETUP_BANGLA.md), then restart the dev server.'),
    h('p', {}, h('a', { href: './' }, '← Back to website')))));
}

function renderLogin(message) {
  const email = h('input', { type: 'email', id: 'em', required: true, autocomplete: 'username' });
  const pw = h('input', { type: 'password', id: 'pw', required: true, autocomplete: 'current-password' });
  const msg = h('p', { class: 'msg', role: 'alert' }, message || '');
  const btn = h('button', { class: 'btn', type: 'submit' }, 'Sign in');
  const form = h('form', { class: 'form', on: { submit: async (e) => {
    e.preventDefault(); btn.disabled = true; msg.textContent = '';
    const { data, error } = await sb.auth.signInWithPassword({ email: email.value.trim(), password: pw.value });
    btn.disabled = false;
    if (error) { msg.textContent = error.message; return; }
    enter(data.user);
  } } },
  h('div', { class: 'fld' }, h('label', { for: 'em' }, 'Email'), email),
  h('div', { class: 'fld' }, h('label', { for: 'pw' }, 'Password'), pw), btn, msg);
  root.replaceChildren(h('main', { class: 'center' }, h('div', { class: 'card' }, h('p', { class: 'kicker' }, 'Admin'), h('h1', {}, 'Sign in'), form, h('p', { class: 'hint' }, 'There is no public sign-up. Only accounts listed in admin_users can edit content.'), h('p', {}, h('a', { href: './' }, '← Back to website')))));
}

async function enter(u) {
  // authorization check: the DB only lets admins read their own admin_users row
  try {
    const row = await q(sb.from('admin_users').select('user_id').eq('user_id', u.id).maybeSingle());
    if (!row) { await sb.auth.signOut(); return renderLogin('This account is not an administrator. Add it to admin_users (see setup guide).'); }
  } catch (e) { await sb.auth.signOut(); return renderLogin('Could not verify admin access: ' + e.message + ' (did you run the SQL migrations?)'); }
  user = u;
  cats = await q(sb.from('skill_categories').select('*').order('sort_order')).catch(() => []);
  renderShell();
  route();
  addEventListener('hashchange', route);
}

/* ------------------------------------------------------------------ shell + routing */
const NAV = [
  ['dashboard', 'Dashboard'], ['projects', 'Projects'], ['notes', 'Notes (blog)'], ['story_chapters', 'Story chapters'], ['profile', 'About / profile'],
  ['skills', 'Skills'], ['skill_categories', 'Skill categories'], ['education', 'Education'], ['achievements', 'Achievements'],
  ['social_links', 'Social links'], ['settings', 'Website settings'], ['import', 'Import starter content'],
];
let main;
function renderShell() {
  main = h('main', { id: 'main', class: 'main', tabindex: '-1' });
  const side = h('nav', { class: 'side', 'aria-label': 'Admin' },
    h('a', { class: 'logo', href: './' }, 'Anik', h('i', {}, '.'), h('small', {}, ' admin')),
    ...NAV.map(([k, l]) => h('a', { href: '#' + k, 'data-k': k }, l)),
    h('div', { class: 'who' }, h('span', { class: 'hint' }, user.email),
      h('a', { href: './', target: '_blank', rel: 'noopener' }, 'View website ↗'),
      h('button', { class: 'btn btn--ghost sm', on: { click: async () => { await sb.auth.signOut(); location.hash = ''; location.reload(); } } }, 'Sign out')));
  root.replaceChildren(h('div', { class: 'layout' }, side, main));
}

async function route() {
  const [name, id] = (location.hash.slice(1) || 'dashboard').split('/');
  document.querySelectorAll('.side a[data-k]').forEach((a) => a.setAttribute('aria-current', a.dataset.k === name ? 'page' : 'false'));
  main.replaceChildren(h('p', { class: 'hint' }, 'Loading…'));
  try {
    if (name === 'dashboard') await dashboard();
    else if (name === 'profile') await singleton('profile', 'About / profile', PROFILE_FIELDS);
    else if (name === 'settings') await settings();
    else if (name === 'import') await importer();
    else if (ENTITIES[name]) id ? await editor(name, id) : await list(name);
    else await dashboard();
  } catch (e) { main.replaceChildren(h('p', { class: 'msg' }, 'Error: ' + e.message)); err(e); }
  main.focus({ preventScroll: true });
}

/* ------------------------------------------------------------------ dashboard */
async function dashboard() {
  const tables = ['projects', 'skills', 'education', 'achievements', 'story_chapters', 'notes'];
  const res = await Promise.all(tables.map((t) => sb.from(t).select('*').order('updated_at', { ascending: false })));
  const by = Object.fromEntries(tables.map((t, i) => [t, res[i].data || []]));
  const stat = (n, label, sub) => h('div', { class: 'stat' }, h('b', {}, String(n)), h('span', {}, label), sub ? h('small', {}, sub) : null);
  const p = by.projects, ch = by.story_chapters;
  const recent = tables.flatMap((t) => by[t].map((r) => ({ t, r }))).sort((a, b) => new Date(b.r.updated_at) - new Date(a.r.updated_at)).slice(0, 8);
  main.replaceChildren(
    h('h1', {}, 'Dashboard'),
    h('div', { class: 'stats' },
      stat(p.length, 'Projects', `${p.filter((x) => x.published).length} published · ${p.filter((x) => !x.published).length} draft`),
      stat(ch.filter((x) => x.enabled).length, 'Story chapters enabled', `of ${ch.length}`),
      stat(by.skills.length, 'Skills'), stat(by.notes.length, 'Notes', `${by.notes.filter((x) => x.published).length} published`), stat(by.education.length, 'Education entries'), stat(by.achievements.length, 'Achievements')),
    !p.length && !ch.length ? h('div', { class: 'card note' }, h('b', {}, 'Your database is empty. '), h('a', { href: '#import' }, 'Import the starter content'), ' (your existing portfolio data) to begin editing.') : null,
    h('h2', {}, 'Recent updates'),
    recent.length ? h('ul', { class: 'rows' }, ...recent.map(({ t, r }) => h('li', {}, h('span', {}, ENTITIES[t].label(r, ctx()) || '(untitled)'), h('span', { class: 'hint' }, `${ENTITIES[t].title} · ${new Date(r.updated_at).toLocaleString()}`)))) : h('p', { class: 'hint' }, 'Nothing yet.'));
}

/* ------------------------------------------------------------------ list + reorder + publish */
async function list(name) {
  const E = ENTITIES[name];
  if (name === 'skills' || name === 'projects') cats = await q(sb.from('skill_categories').select('*').order('sort_order'));
  const rows = await q(sb.from(E.table).select('*').order(E.order, { ascending: true }));
  const c = ctx();
  const renumber = async (arr) => {
    await Promise.all(arr.map((r, i) => sb.from(E.table).update({ [E.order]: i * 10 }).eq('id', r.id).then(({ error }) => { if (error) throw error; })));
    route();
  };
  const move = (i, d) => async () => { const a = rows.slice(); const [x] = a.splice(i, 1); a.splice(i + d, 0, x); try { await renumber(a); } catch (e) { err(e); } };
  const toggle = (r) => async () => {
    try { await q(sb.from(E.table).update({ [E.publishKey]: !r[E.publishKey] }).eq('id', r.id)); toast(r[E.publishKey] ? 'Unpublished' : 'Published'); route(); } catch (e) { err(e); }
  };
  main.replaceChildren(
    h('div', { class: 'head' }, h('h1', {}, E.title), h('a', { class: 'btn', href: `#${name}/new` }, `+ New ${E.single}`)),
    rows.length ? h('ul', { class: 'rows' }, ...rows.map((r, i) => h('li', {},
      h('div', { class: 'rowmain' }, h('a', { href: `#${name}/${r.id}` }, E.label(r, c) || '(untitled)'), h('span', { class: 'hint' }, E.sub?.(r, c) || '')),
      h('div', { class: 'rowact' },
        h('button', { class: 'pill ' + (r[E.publishKey] ? 'on' : ''), type: 'button', on: { click: toggle(r) }, 'aria-pressed': String(!!r[E.publishKey]), title: 'Click to toggle' }, r[E.publishKey] ? (E.publishLabel ? 'Enabled' : 'Published') : (E.publishLabel ? 'Disabled' : 'Draft')),
        h('button', { class: 'btn btn--ghost sm', type: 'button', disabled: i === 0, on: { click: move(i, -1) }, 'aria-label': 'Move up' }, '↑'),
        h('button', { class: 'btn btn--ghost sm', type: 'button', disabled: i === rows.length - 1, on: { click: move(i, 1) }, 'aria-label': 'Move down' }, '↓'),
        h('a', { class: 'btn btn--ghost sm', href: `#${name}/${r.id}` }, 'Edit'))))) : h('p', { class: 'hint' }, 'Nothing here yet. Add one, or import the starter content.'));
}

/* ------------------------------------------------------------------ editor */
async function editor(name, id) {
  const E = ENTITIES[name];
  if (name === 'skills') cats = await q(sb.from('skill_categories').select('*').order('sort_order'));
  const isNew = id === 'new';
  const row = isNew ? { ...E.defaults } : await q(sb.from(E.table).select('*').eq('id', id).single());
  const form = buildForm(E.fields, row, ctx());
  const save = h('button', { class: 'btn', type: 'button' }, 'Save');
  const del = isNew ? null : h('button', { class: 'btn btn--danger', type: 'button' }, 'Delete');
  save.addEventListener('click', async () => {
    let payload; try { payload = form.read(); } catch (e) { return err(e); }
    save.disabled = true;
    try {
      if (isNew) {
        payload[E.order] = (await q(sb.from(E.table).select(E.order).order(E.order, { ascending: false }).limit(1)))[0]?.[E.order] + 10 || 0;
        const created = await q(sb.from(E.table).insert(payload).select().single());
        toast('Created'); location.hash = `#${name}/${created.id}`;
      } else { await q(sb.from(E.table).update(payload).eq('id', id)); toast('Saved ✓'); }
    } catch (e) { err(e.code === '23505' ? new Error('That slug/key is already used. Pick another.') : e); }
    finally { save.disabled = false; }
  });
  del?.addEventListener('click', async () => {
    if (!confirm(`Delete "${E.label(row, ctx())}" permanently?`)) return;
    try { await q(sb.from(E.table).delete().eq('id', id)); toast('Deleted'); location.hash = '#' + name; } catch (e) { err(e); }
  });
  main.replaceChildren(
    h('a', { class: 'back', href: '#' + name }, '← ' + E.title),
    h('h1', {}, isNew ? `New ${E.single}` : E.label(row, ctx())),
    form.el, h('div', { class: 'actions' }, save, del),
    E.gallery && !isNew ? await gallery(id) : E.gallery ? h('p', { class: 'hint' }, 'Save the project first, then you can add gallery screenshots.') : null);
}

async function gallery(projectId) {
  const imgs = await q(sb.from('project_images').select('*').eq('project_id', projectId).order('sort_order'));
  const box = h('section', { class: 'gal' }, h('h2', {}, 'Gallery screenshots'));
  const file = h('input', { type: 'file', accept: IMG.join(','), multiple: true, 'aria-label': 'Upload screenshots' });
  file.addEventListener('change', async () => {
    let n = imgs.length ? Math.max(...imgs.map((i) => i.sort_order)) + 10 : 0;
    for (const f of file.files) {
      try { const path = await upload(f, 'gallery', false); await q(sb.from('project_images').insert({ project_id: projectId, path, sort_order: n })); n += 10; toast('Added ' + f.name); } catch (e) { err(e); }
    }
    route();
  });
  box.append(h('div', { class: 'imgctl' }, file, h('span', { class: 'hint' }, 'JPG/PNG/WebP/GIF, max 5 MB each')));
  const grid = h('div', { class: 'galgrid' });
  imgs.forEach((im, i) => {
    const en = h('input', { type: 'text', value: im.caption?.en || '', placeholder: 'Caption EN' }), bn = h('input', { type: 'text', value: im.caption?.bn || '', placeholder: 'ক্যাপশন', lang: 'bn' });
    const swap = (d) => async () => { const o = imgs[i + d]; try { await q(sb.from('project_images').update({ sort_order: o.sort_order }).eq('id', im.id)); await q(sb.from('project_images').update({ sort_order: im.sort_order }).eq('id', o.id)); route(); } catch (e) { err(e); } };
    grid.append(h('figure', {}, h('img', { src: mediaUrl(im.path), alt: '' }), en, bn, h('div', { class: 'rowact' },
      h('button', { class: 'btn sm', type: 'button', on: { click: async () => { try { await q(sb.from('project_images').update({ caption: { en: en.value.trim(), bn: bn.value.trim() } }).eq('id', im.id)); toast('Caption saved'); } catch (e) { err(e); } } } }, 'Save'),
      h('button', { class: 'btn btn--ghost sm', type: 'button', disabled: i === 0, on: { click: swap(-1) } }, '↑'),
      h('button', { class: 'btn btn--ghost sm', type: 'button', disabled: i === imgs.length - 1, on: { click: swap(1) } }, '↓'),
      h('button', { class: 'btn btn--danger sm', type: 'button', on: { click: async () => { if (!confirm('Remove this image?')) return; try { await sb.storage.from('media').remove([im.path]); await q(sb.from('project_images').delete().eq('id', im.id)); route(); } catch (e) { err(e); } } } }, 'Delete'))));
  });
  box.append(grid); return box;
}

/* ------------------------------------------------------------------ singletons */
async function singleton(table, title, fields) {
  const row = (await q(sb.from(table).select('*').eq('id', 1).maybeSingle())) || {};
  const seedRow = { ...SEED.profile, ...Object.fromEntries(Object.entries(row).filter(([, v]) => v != null && v !== '')) };
  const form = buildForm(fields, Object.keys(row).length ? row : seedRow, ctx());
  const save = h('button', { class: 'btn', type: 'button', on: { click: async () => {
    let p; try { p = form.read(); } catch (e) { return err(e); }
    try { await q(sb.from(table).upsert({ id: 1, ...p })); toast('Saved ✓'); } catch (e) { err(e); }
  } } }, 'Save');
  main.replaceChildren(h('h1', {}, title), !Object.keys(row).length ? h('p', { class: 'card note' }, 'No profile row yet: the form is pre-filled with your current website content. Save to store it.') : null, form.el, h('div', { class: 'actions' }, save));
}

async function settings() {
  const rows = await q(sb.from('site_settings').select('*'));
  const cur = { ...SEED.settings, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
  const form = buildForm(SETTINGS_FIELDS, cur, ctx());
  const save = h('button', { class: 'btn', type: 'button', on: { click: async () => {
    let p; try { p = form.read(); } catch (e) { return err(e); }
    try { await q(sb.from('site_settings').upsert(Object.entries(p).map(([key, value]) => ({ key, value: value ?? '' })))); toast('Saved ✓'); } catch (e) { err(e); }
  } } }, 'Save');
  main.replaceChildren(h('h1', {}, 'Website settings'), form.el, h('div', { class: 'actions' }, save));
}

/* ------------------------------------------------------------------ starter content import */
async function importer() {
  const out = h('pre', { class: 'log' });
  const go = h('button', { class: 'btn', type: 'button' }, 'Import starter content');
  go.addEventListener('click', async () => {
    if (!confirm('Import your original portfolio content into empty tables? Existing tables with data are left untouched.')) return;
    go.disabled = true; out.textContent = '';
    const log = (s) => (out.textContent += s + '\n');
    const empty = async (t) => ((await sb.from(t).select('*', { count: 'exact', head: true })).count || 0) === 0;
    try {
      if (await empty('profile')) { await q(sb.from('profile').upsert({ id: 1, ...SEED.profile })); log('✓ profile'); } else log('– profile (exists)');
      if (await empty('site_settings')) { await q(sb.from('site_settings').insert(Object.entries(SEED.settings).map(([key, value]) => ({ key, value })))); log('✓ site_settings'); } else log('– site_settings (exists)');
      if (await empty('social_links')) { await q(sb.from('social_links').insert(SEED.social_links)); log('✓ social_links'); } else log('– social_links (exists)');
      let catRows = await q(sb.from('skill_categories').select('*'));
      if (!catRows.length) { catRows = await q(sb.from('skill_categories').insert(SEED.skill_categories).select()); log('✓ skill_categories'); } else log('– skill_categories (exists)');
      if (await empty('skills')) {
        const id = Object.fromEntries(catRows.map((c) => [c.key, c.id]));
        await q(sb.from('skills').insert(SEED.skills.filter((s) => id[s.category]).map(({ category, ...s }) => ({ ...s, category_id: id[category] })))); log('✓ skills');
      } else log('– skills (exists)');
      if (await empty('projects')) { await q(sb.from('projects').insert(SEED.projects.map(({ gallery, ...p }) => p))); log('✓ projects'); } else log('– projects (exists)');
      if (await empty('education')) { await q(sb.from('education').insert(SEED.education)); log('✓ education'); } else log('– education (exists)');
      if (await empty('achievements')) { await q(sb.from('achievements').insert(SEED.achievements)); log('✓ achievements'); } else log('– achievements (exists)');
      if (await empty('notes')) { await q(sb.from('notes').insert(SEED.notes || [])); log('✓ notes'); } else log('– notes (exists)');
      if (await empty('story_chapters')) { await q(sb.from('story_chapters').insert(SEED.story_chapters)); log('✓ story_chapters'); } else log('– story_chapters (exists)');
      log('\nDone. Open the website to see the live content.'); toast('Import complete');
    } catch (e) { log('✗ ' + e.message); err(e); } finally { go.disabled = false; }
  });
  main.replaceChildren(h('h1', {}, 'Import starter content'),
    h('p', {}, 'Copies the content from your original portfolio (projects, skills, education, achievements, story chapters, social links, settings) into the database so you can edit it here. Safe to run more than once: tables that already contain data are skipped.'),
    h('div', { class: 'actions' }, go), out);
}

boot();
