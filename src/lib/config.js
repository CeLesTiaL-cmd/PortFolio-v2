// Public build-time configuration. Only the URL and the anon/publishable key belong here.
export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
export const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_KEY);
export const SITE_URL = 'https://anik.is-a.dev';
