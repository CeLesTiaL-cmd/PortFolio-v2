/**
 * Content layer.
 *  1. The site always has content: the bundled seed (your original portfolio data).
 *  2. If Supabase is configured, published rows are fetched (plain REST, no SDK => small bundle)
 *     and replace the seed per entity. Cached for instant repeat visits (stale-while-revalidate).
 *  3. If Supabase is missing / offline / a table is empty, that entity silently falls back to the seed.
 */
import seed from '../data/seed.json';
import { SUPABASE_URL, SUPABASE_KEY, hasSupabase } from './config.js';
import { store } from './util.js';

const CACHE_KEY = 'pf_content_v1';
const TABLES = ['profile', 'site_settings', 'social_links', 'skill_categories', 'skills', 'projects', 'project_images', 'education', 'achievements', 'story_chapters', 'notes'];

export const SEED = seed;

/** Turn a stored path into a URL. Bundled files use "images/..", uploads live in the Supabase "media" bucket. */
export function mediaUrl(path) {
  if (!path) return '';
  if (/^(https?:|data:)/i.test(path)) return path;
  if (path.startsWith('images/')) return import.meta.env.BASE_URL + path;
  if (!SUPABASE_URL) return '';
  return `${SUPABASE_URL}/storage/v1/object/public/media/${path.split('/').map(encodeURIComponent).join('/')}`;
}

async function rest(table) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=*`, {
      headers: { apikey: SUPABASE_KEY, Accept: 'application/json' },
      signal: ctl.signal,
    });
    if (!r.ok) throw new Error(`${table}: HTTP ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchRemote() {
  const out = {};
  let ok = 0;
  await Promise.all(
    TABLES.map(async (t) => {
      try { out[t] = await rest(t); ok++; } catch (e) { out[t] = null; console.warn('[content]', e.message); }
    })
  );
  return ok ? out : null;
}

const bySort = (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0);

function isEmpty(v) {
  if (v == null || v === '') return true;
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === 'object') return Object.values(v).every(isEmpty);
  return false;
}

function normalize(remote) {
  const has = (t) => Array.isArray(remote?.[t]) && remote[t].length > 0;

  // profile: field-by-field, remote wins only when it actually has content
  const profile = { ...seed.profile };
  const rp = remote?.profile?.[0];
  if (rp) for (const k of Object.keys(seed.profile)) if (!isEmpty(rp[k])) profile[k] = rp[k];

  // settings: key/value rows over seed defaults
  const settings = { ...seed.settings };
  if (has('site_settings')) for (const row of remote.site_settings) if (!isEmpty(row.value) || typeof row.value === 'boolean') settings[row.key] = row.value;

  const socials = (has('social_links') ? remote.social_links : seed.social_links).slice().sort(bySort);

  const catsRaw = has('skill_categories') ? remote.skill_categories : seed.skill_categories.map((c) => ({ ...c, id: c.key }));
  const categories = catsRaw.slice().sort(bySort);
  const catKey = new Map(categories.map((c) => [c.id, c.key]));
  const skills = (has('skills') ? remote.skills.map((s) => ({ ...s, category: catKey.get(s.category_id) })) : seed.skills)
    .filter((s) => s.category)
    .sort(bySort);

  const gallery = new Map();
  if (has('project_images')) for (const im of remote.project_images.slice().sort(bySort)) {
    if (!gallery.has(im.project_id)) gallery.set(im.project_id, []);
    gallery.get(im.project_id).push(im);
  }
  const projects = (has('projects') ? remote.projects.map((p) => ({ ...p, gallery: gallery.get(p.id) || [] })) : seed.projects).slice().sort(bySort);

  const education = (has('education') ? remote.education : seed.education).slice().sort(bySort);
  const achievements = (has('achievements') ? remote.achievements : seed.achievements).slice().sort(bySort);
  const chapters = (has('story_chapters') ? remote.story_chapters : seed.story_chapters).filter((c) => c.enabled !== false).sort(bySort);

  // notes: newest first. Empty remote table => bundled starter note
  const notes = (has('notes') ? remote.notes : seed.notes || []).slice().sort((a, b) => new Date(b.published_at) - new Date(a.published_at));

  return { profile, settings, socials, categories, skills, projects, education, achievements, chapters, notes, source: remote ? 'remote' : 'seed' };
}

function readCache() {
  try {
    const raw = store.get(CACHE_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw);
    return Date.now() - c.t < 7 * 864e5 ? c.remote : null;
  } catch { return null; }
}

let current = normalize(hasSupabase ? readCache() : null);
let sig = JSON.stringify(current);
const subs = new Set();

export const getContent = () => current;
export const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
export const mainProjects = (c = current) => c.projects.filter((p) => p.kind !== 'other');
export const otherProjects = (c = current) => c.projects.filter((p) => p.kind === 'other');

/** Fetch fresh content; notifies subscribers only if something changed. Safe to call repeatedly. */
export async function refresh() {
  if (!hasSupabase) return false;
  const remote = await fetchRemote();
  if (!remote) return false;
  const next = normalize(remote);
  const s = JSON.stringify(next);
  if (s === sig) return false;
  current = next; sig = s;
  store.set(CACHE_KEY, JSON.stringify({ t: Date.now(), remote }));
  subs.forEach((f) => f(current));
  return true;
}

/** Transparent cut-out used for the big editorial portrait (falls back to the plain portrait for custom uploads). */
export const portraitCut = (p) => mediaUrl(p.portrait === 'images/anik.webp' ? 'images/anik-cut.webp' : p.portrait);
