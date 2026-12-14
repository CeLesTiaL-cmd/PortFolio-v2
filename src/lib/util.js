export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/** Escape any text that comes from the CMS before it is placed in innerHTML. */
export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '');

export const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable: ignore */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};

export const prefersReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Phones / touch tablets get the lightweight story variant. */
export const isCompact = () => matchMedia('(max-width: 820px), (hover: none) and (pointer: coarse)').matches;

export const pad2 = (n) => String(n).padStart(2, '0');
