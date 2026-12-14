/** Small desktop-only interaction effects: cursor feedback + magnetic CTAs. No dependencies. */
import { $, $$ } from './util.js';

export function initCursor() {
  const el = $('#cursor');
  if (!el || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let x = -100, y = -100, raf = 0;
  const paint = () => { el.style.transform = `translate3d(${x}px,${y}px,0)`; raf = 0; };
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    x = e.clientX; y = e.clientY; el.classList.add('show');
    if (!raf) raf = requestAnimationFrame(paint);
  }, { passive: true });
  document.addEventListener('pointerover', (e) => {
    el.classList.toggle('hot', !!e.target.closest('a, button, [role="button"], input, textarea, .pcard'));
  });
  document.addEventListener('pointerleave', () => el.classList.remove('show'));
}

/** Gentle magnetic pull for elements marked [data-magnetic]. Pointer devices only. */
export function initMagnetic(root = document) {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  $$('[data-magnetic]', root).forEach((el) => {
    if (el.__mag) return; el.__mag = true;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * 0.22, dy = (e.clientY - (r.top + r.height / 2)) * 0.3;
      el.style.transform = `translate(${dx}px,${dy}px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}

/** Scroll-reveal for the normal portfolio (IntersectionObserver, transform/opacity only). */
let io;
export function observeReveals(root = document) {
  const els = $$('.rv:not(.in)', root);
  if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
  io ||= new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach((e) => io.observe(e));
}
