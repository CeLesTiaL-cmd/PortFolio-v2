import { store } from './util.js';
import { SVG } from './icons.js';
import { t } from './i18n.js';

const subs = new Set();
export const getTheme = () => document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
export function setTheme(m) {
  document.documentElement.setAttribute('data-theme', m);
  store.set('theme', m);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', m === 'dark' ? '#0F0F0F' : '#F4EFE5');
  subs.forEach((f) => f(m));
}
export const toggleTheme = () => setTheme(getTheme() === 'dark' ? 'light' : 'dark');
export const onTheme = (f) => { subs.add(f); return () => subs.delete(f); };
export const themeIcon = () => (getTheme() === 'dark' ? SVG.sun : SVG.moon);
export const themeLabel = () => (getTheme() === 'dark' ? t('theme_to_light') : t('theme_to_dark'));
