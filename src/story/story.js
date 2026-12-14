/**
 * Cinematic first-visit story. Eight chapters, driven entirely by scroll.
 *
 *  - Desktop  : pinned scenes + scrubbed timelines (zoom, mask reveals, horizontal device track).
 *  - Mobile   : NO pinning. Native touch scrolling with lightweight transform/opacity reveals.
 *  - Reduced  : everything visible, no scrubbing, no motion.
 *
 * All animation is created inside gsap.matchMedia(), so unmount() reverts every tween and
 * ScrollTrigger in one call (no leaks, no duplicate instances).
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { esc, safeUrl, pad2, $, $$ } from '../lib/util.js';
import { L, LA, t, locale, digits } from '../lib/i18n.js';
import { mediaUrl, mainProjects, portraitCut } from '../lib/content.js';
import { setStoryChapter, setProgress } from '../shell.js';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const TONES = {
  intro: ['#F4EFE5', 'light'], who: ['#F4EFE5', 'light'], education: ['#E50914', 'dark'],
  journey: ['#08090D', 'dark'], products: ['#08090D', 'dark'], achievements: ['#F4EFE5', 'light'],
  now: ['#151515', 'dark'], ending: ['#F4EFE5', 'light'], custom: ['#F4EFE5', 'light'],
};

let mm = null;
let rootEl = null;
let opts = null;
let imgTimer = 0;
let finished = false;

/* ------------------------------------------------------------------ helpers */

const words = (text) =>
  esc(text).split(/\s+/).filter(Boolean).map((w) => `<span class="w"><span class="wi">${w}</span></span>`).join(' ');

const tornEdge = () => {
  // deterministic jagged "torn paper" edge for the red band
  const pts = [];
  for (let i = 0; i <= 40; i++) pts.push(`${(i * 2.5).toFixed(1)}% ${(Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1) * 14).toFixed(1)}px`);
  return `polygon(${pts.join(',')},100% 100%,0 100%)`;
};

const fmtPeriod = (p) => {
  const m = /^(\d{4})-(\d{2})$/.exec(p || '');
  if (!m) return digits(p || '');
  return new Intl.DateTimeFormat(locale(), { month: 'short', year: 'numeric' }).format(new Date(+m[1], +m[2] - 1, 1));
};

const host = (u) => { try { return new URL(u).host; } catch { return ''; } };

/* ------------------------------------------------------------------ scene markup */

const SCENES = {
  intro(ch, c, i) {
    const p = c.profile;
    const lines = (p.name || 'Anik Biswas').toUpperCase().split(/\s+/);
    return `
    <div class="in__grid"></div>
    <div class="in__meta mono"><span>${esc(L(ch.title) === p.name ? 'Portfolio' : L(ch.title))}</span><span>${new Date().getFullYear()}</span></div>
    <div class="in__stage">
      <h1 class="in__name display" aria-label="${esc(p.name)}">${lines.map((l) => `<span class="ln"><b>${esc(l)}</b></span>`).join('')}</h1>
      <div class="in__portrait"><img src="${esc(portraitCut(p))}" alt="${esc(p.name)}" width="900" height="900" fetchpriority="high"></div>
    </div>
    <div class="in__band" style="--torn:${tornEdge()}">
      <ul class="in__roles">${LA(p.roles).map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
      <div class="in__cta">
        <button type="button" class="sbtn sbtn--solid" data-act="next" data-magnetic>${esc(t('story_start'))} ${icon('x-down')}</button>
        <button type="button" class="sbtn" data-act="skip">${esc(t('story_skip'))}</button>
      </div>
    </div>`;
  },

  who(ch, c, i) {
    const p = c.profile, paras = LA(p.intro);
    return `
    <div class="wh">
      <figure class="wh__frame"><img src="${esc(mediaUrl(p.portrait))}" alt="${esc(p.name)}" width="900" height="900" loading="lazy"><figcaption class="mono">${esc(p.location || '')}</figcaption></figure>
      <div class="wh__text">
        <p class="skick"><span>${pad2(i)}</span> ${esc(L(ch.title))}</p>
        ${paras[0] ? `<h2 class="big wh__lead" aria-label="${esc(paras[0])}">${words(paras[0])}</h2>` : ''}
        ${L(ch.body) ? `<p class="slead rise">${esc(L(ch.body))}</p>` : ''}
        <div class="wh__paras">${paras.slice(1).map((x) => `<p class="rise">${esc(x)}</p>`).join('')}</div>
      </div>
    </div>`;
  },

  education(ch, c, i) {
    const rows = c.education.slice().reverse(); // earliest first: it tells "where it started"
    return `
    <div class="ed">
      <div class="ed__head">
        <p class="skick"><span>${pad2(i)}</span> ${esc(L(ch.title))}</p>
        <h2 class="big" aria-label="${esc(L(ch.body) || L(ch.title))}">${words(L(ch.body) || L(ch.title))}</h2>
      </div>
      <ol class="ed__rows">
        ${rows.map((e) => `
        <li class="ed__row">
          <span class="ed__year mono">${esc(L(e.period))}</span>
          <div class="ed__main"><h3>${esc(L(e.level))}</h3><p>${esc(L(e.institution))}</p></div>
          <div class="ed__logo">${e.logo ? `<img src="${esc(mediaUrl(e.logo))}" alt="" loading="lazy" width="96" height="96">` : `<b>${esc(e.code || '')}</b>`}</div>
          <span class="ed__res">${esc(L(e.result))}</span>
        </li>`).join('')}
      </ol>
      <span class="ed__line" aria-hidden="true"></span>
    </div>`;
  },

  journey(ch, c, i) {
    const cats = c.categories.map((cat) => ({
      cat, items: c.skills.filter((s) => s.category === cat.key && s.icon && !String(s.icon).startsWith('ms-')),
    })).filter((g) => g.items.length);
    return `
    <div class="jr">
      <div class="jr__head">
        <p class="skick"><span>${pad2(i)}</span> ${esc(L(ch.title))}</p>
        ${L(ch.body) ? `<h2 class="jr__lead" aria-label="${esc(L(ch.body))}">${words(L(ch.body))}</h2>` : ''}
      </div>
      <div class="jr__rows">
        ${cats.map((g) => `
        <div class="jr__row">
          <span class="jr__lab mono">${esc(L(g.cat.name))}</span>
          <p class="jr__words">${g.items.map((s) => `<span class="jw">${esc(s.name)}</span>`).join('<i class="jsep" aria-hidden="true">/</i>')}</p>
        </div>`).join('')}
      </div>
    </div>`;
  },

  products(ch, c, i) {
    const list = mainProjects(c).filter((p) => p.cover).slice(0, 7);
    const tints = ['#E50914', '#2B6BFF', '#14B87A', '#FF7138', '#9B5CFF', '#E5B509', '#00B5D8'];
    return `
    <div class="pr__tints" aria-hidden="true">${list.map((p, k) => `<span style="--tint:${tints[k % tints.length]}"></span>`).join('')}</div>
    <div class="pr__head">
      <div><p class="skick"><span>${pad2(i)}</span> ${esc(L(ch.title))}</p>
        ${L(ch.body) ? `<p class="pr__sub">${esc(L(ch.body))}</p>` : ''}</div>
      <p class="pr__count mono"><b>01</b> / ${pad2(list.length)}</p>
    </div>
    <div class="pr__view"><div class="pr__track">
      ${list.map((p, k) => `
      <article class="pr__panel" aria-label="${esc(p.name)}">
        <div class="pr__text">
          <p class="mono pr__n">${pad2(k + 1)}</p>
          <h3 class="pr__name">${esc(p.name)}</h3>
          <span class="pill pill--${esc(p.status)}">${esc(t('status_' + p.status))}</span>
          <p class="pr__desc">${esc(L(p.summary))}</p>
          <div class="chips">${(p.tech || []).map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>
          <div class="pr__links">
            ${safeUrl(p.live_url) ? `<a class="sbtn sbtn--solid" href="${esc(p.live_url)}" target="_blank" rel="noopener noreferrer">${esc(t('s_visit'))} ${icon('x-arrow')}</a>` : ''}
            ${safeUrl(p.github_url) ? `<a class="sbtn" href="${esc(p.github_url)}" target="_blank" rel="noopener noreferrer">GitHub</a>` : ''}
            <a class="sbtn" href="#p-${esc(p.slug)}" data-nav="p-${esc(p.slug)}">${esc(t('details'))}</a>
          </div>
        </div>
        <div class="pr__device"><div class="device">
          <div class="device__bar"><i></i><i></i><i></i><span>${esc(host(p.live_url) || host(p.github_url) || p.name)}</span></div>
          <img src="${esc(mediaUrl(p.cover))}" alt="${esc(p.name)} screenshot" width="1400" height="760" loading="lazy">
        </div></div>
      </article>`).join('')}
    </div></div>`;
  },

  achievements(ch, c, i) {
    return `
    <div class="ac">
      <div class="ac__head">
        <p class="skick"><span>${pad2(i)}</span> ${esc(L(ch.title))}</p>
        <h2 class="big" aria-label="${esc(L(ch.body) || L(ch.title))}">${words(L(ch.body) || L(ch.title))}</h2>
      </div>
      <ol class="ac__list"><span class="ac__line" aria-hidden="true"></span>
        ${c.achievements.map((a) => `
        <li class="ac__item">
          <time class="mono">${esc(fmtPeriod(a.period))}</time>
          <div><h3>${esc(L(a.title))}</h3><ul>${LA(a.details).map((d) => `<li>${esc(d)}</li>`).join('')}</ul></div>
        </li>`).join('')}
      </ol>
    </div>`;
  },

  now(ch, c, i) {
    const items = LA(c.profile.interests);
    return `
    <div class="nw__glow" aria-hidden="true"></div>
    <div class="nw">
      <p class="skick"><span>${pad2(i)}</span> ${esc(L(ch.title))}</p>
      ${L(ch.body) ? `<p class="slead">${esc(L(ch.body))}</p>` : ''}
      <ol class="nw__list">${items.map((x) => `<li class="nw__line"><span class="nw__t">${esc(x)}</span><u aria-hidden="true"></u></li>`).join('')}</ol>
    </div>`;
  },

  ending(ch, c, i) {
    const p = c.profile;
    return `
    <div class="en">
      <div class="en__portrait"><img src="${esc(mediaUrl(ch.image || p.portrait))}" alt="${esc(p.name)}" width="900" height="900" loading="lazy"></div>
      <p class="skick en__k"><span>${pad2(i)}</span> ${esc(L(ch.title))}</p>
      <h2 class="en__line display" aria-label="${esc(L(ch.body))}">${words(L(ch.body))}</h2>
      <span class="en__bar" aria-hidden="true"></span>
      <button type="button" class="sbtn sbtn--red en__cta" data-act="enter" data-magnetic>${esc(t('story_enter'))} ${icon('x-right')}</button>
    </div>`;
  },

  custom(ch, c, i) {
    return `
    <div class="cu">
      <p class="skick"><span>${pad2(i)}</span> ${esc(L(ch.title))}</p>
      <h2 class="big" aria-label="${esc(L(ch.title))}">${words(L(ch.title))}</h2>
      ${L(ch.body) ? `<p class="slead rise">${esc(L(ch.body))}</p>` : ''}
      ${ch.image ? `<img class="cu__img" src="${esc(mediaUrl(ch.image))}" alt="" loading="lazy">` : ''}
    </div>`;
  },
};
// tiny inline icons used by story buttons
const XI = {
  'x-down': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
  'x-right': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  'x-arrow': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>',
};
function icon(k) { return XI[k] || ''; }

/* ------------------------------------------------------------------ build */

function build(content) {
  const chapters = content.chapters;
  const html = chapters.map((ch, i) => {
    const key = SCENES[ch.key] ? ch.key : 'custom';
    const [bg, tone] = TONES[key];
    const inner = SCENES[key](ch, content, i);
    return `<div class="chap" data-i="${i}" data-key="${esc(ch.key)}" data-bg="${bg}" data-tone="${tone}">
      <section class="scene sc-${key}" id="sc-${esc(ch.key)}" aria-label="${esc(L(ch.title))}">${inner}</section></div>`;
  }).join('');
  rootEl.innerHTML = `<div id="story-bg" aria-hidden="true"></div>${html}<div id="story-end" aria-hidden="true"></div><div id="story-fade" aria-hidden="true"></div>`;
}

/* ------------------------------------------------------------------ animation */

function animate(content) {
  const chapters = $$('.chap', rootEl);
  const n = chapters.length;
  mm = gsap.matchMedia();
  mm.add({ any: '(min-width: 0px)', desktop: '(min-width: 821px) and (hover: hover)', reduce: '(prefers-reduced-motion: reduce)' }, (ctx) => {
    const reduce = ctx.conditions.reduce;
    const full = ctx.conditions.desktop && !reduce;
    const lite = !full && !reduce;

    /* ---- per scene ---- */
    chapters.forEach((ch) => {
      const key = $('.scene', ch).className.match(/sc-(\w+)/)[1];
      const scene = $('.scene', ch);
      (SETUP[key] || SETUP.custom)(scene, { full, lite, reduce, content, chapters });
    });

    /* ---- global: progress bar, active chapter, background + tone ---- */
    ScrollTrigger.create({ trigger: rootEl, start: 'top top', end: 'bottom bottom', onUpdate: (s) => setProgress(s.progress) });
    chapters.forEach((ch, i) => {
      const activate = () => {
        const titleEl = $('.scene', ch)?.getAttribute('aria-label') || '';
        setStoryChapter(i, n, titleEl);
        document.documentElement.dataset.tone = ch.dataset.tone;
        gsap.to('#story-bg', { backgroundColor: ch.dataset.bg, duration: reduce ? 0 : 0.7, ease: 'power2.out', overwrite: true });
      };
      ScrollTrigger.create({ trigger: ch, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => s.isActive && activate() });
    });
    setStoryChapter(0, n, $('.scene', chapters[0])?.getAttribute('aria-label') || '');
    document.documentElement.dataset.tone = chapters[0]?.dataset.tone || 'light';
    gsap.set('#story-bg', { backgroundColor: chapters[0]?.dataset.bg || '#F4EFE5' });

    /* ---- exit: scroll-driven cinematic fade into the portfolio ---- */
    const end = $('#story-end');
    if (end) {
      ScrollTrigger.create({
        trigger: end, start: 'top bottom', end: 'top 45%', scrub: reduce ? false : true,
        onUpdate: (s) => { gsap.set('#story-fade', { opacity: s.progress }); if (s.progress >= 0.995) finish(); },
        onLeaveBack: () => gsap.set('#story-fade', { opacity: 0 }),
      });
    }

    /* buttons */
    const click = (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'skip') opts.onSkip();
      if (b.dataset.act === 'enter') finish();
      if (b.dataset.act === 'next') chapters[1]?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    };
    rootEl.addEventListener('click', click);
    const nav = (e) => { const a = e.target.closest('[data-nav]'); if (a && rootEl.contains(a)) { e.preventDefault(); opts.onNavigate(a.dataset.nav); } };
    rootEl.addEventListener('click', nav);

    return () => { rootEl?.removeEventListener('click', click); rootEl?.removeEventListener('click', nav); };
  });

  // layout shifts: fonts + images
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  clearTimeout(imgTimer);
  $$('img', rootEl).forEach((im) => { if (!im.complete) im.addEventListener('load', () => { clearTimeout(imgTimer); imgTimer = setTimeout(() => ScrollTrigger.refresh(), 150); }, { once: true }); });
  requestAnimationFrame(() => ScrollTrigger.refresh());
}

/** Reveal helpers shared by non-pinned (lite / reduce) variants */
function liteReveal(targets, scope, reduce) {
  if (reduce) return;
  gsap.set(targets, { opacity: 0, y: 28 });
  ScrollTrigger.batch(targets, {
    start: 'top 88%', once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out', overwrite: true }),
  });
}
function liteWords(scope, reduce) {
  const w = $$('.wi', scope);
  if (reduce || !w.length) return;
  gsap.set(w, { yPercent: 110 });
  ScrollTrigger.create({ trigger: scope, start: 'top 75%', once: true, onEnter: () => gsap.to(w, { yPercent: 0, duration: 0.9, stagger: 0.035, ease: 'power4.out' }) });
}

const SETUP = {
  /* 00 — INTRO ------------------------------------------------------------ */
  intro(scene, { full, lite, reduce }) {
    const letters = $$('.in__name .ln b', scene);
    const portrait = $('.in__portrait', scene), img = $('.in__portrait img', scene);
    const band = $('.in__band', scene), meta = $('.in__meta', scene);
    const clip = $('.in__stage', scene);
    if (!reduce) {
      gsap.set(letters, { yPercent: 108 });
      gsap.set(img, { scale: 1.18, opacity: 0 });
      gsap.set(band, { yPercent: 100 });
      gsap.set(meta, { opacity: 0 });
      // plays immediately on load: no loading screen, no waiting
      gsap.timeline({ defaults: { ease: 'power4.out' } })
        .to(letters, { yPercent: 0, duration: 1.15, stagger: 0.12 }, 0.05)
        .to(img, { scale: 1, opacity: 1, duration: 1.5 }, 0.2)
        .to(band, { yPercent: 0, duration: 1, ease: 'power3.out' }, 0.55)
        .to(meta, { opacity: 1, duration: 0.8 }, 0.8);
    }
    if (full) {
      // camera push-in on the portrait while the name dissolves
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: scene.parentNode, start: 'top top', end: '+=95%', scrub: 0.6, pin: scene, anticipatePin: 1 } });
      tl.to(clip, { scale: 2.1, transformOrigin: '72% 38%' }, 0)
        .to($('.in__name', scene), { opacity: 0, yPercent: -12 }, 0)
        .to(band, { yPercent: 105 }, 0)
        .to(meta, { opacity: 0 }, 0)
        .to(scene, { opacity: 0.0, ease: 'power1.in' }, 0.78);
    } else if (lite) {
      gsap.to(portrait, { yPercent: -10, ease: 'none', scrollTrigger: { trigger: scene, start: 'top top', end: 'bottom top', scrub: true } });
    }
  },

  /* 01 — WHO I AM --------------------------------------------------------- */
  who(scene, { full, lite, reduce }) {
    const frame = $('.wh__frame', scene), img = $('.wh__frame img', scene);
    const lead = $$('.wh__lead .wi', scene), rise = $$('.rise', scene), kick = $('.skick', scene);
    if (reduce) return;
    if (full) {
      gsap.set(frame, { clipPath: 'inset(100% 0% 0% 0%)' });
      gsap.set(img, { scale: 1.4 });
      gsap.set(lead, { yPercent: 115 });
      gsap.set(rise, { opacity: 0, y: 34 });
      gsap.set(kick, { opacity: 0 });
      const tl = gsap.timeline({ defaults: { ease: 'power2.out' }, scrollTrigger: { trigger: scene.parentNode, start: 'top top', end: '+=105%', scrub: 0.6, pin: scene, anticipatePin: 1 } });
      tl.to(frame, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power3.inOut' }, 0)
        .to(img, { scale: 1, duration: 1.4, ease: 'none' }, 0)
        .to(kick, { opacity: 1, duration: 0.4 }, 0.3)
        .to(lead, { yPercent: 0, stagger: 0.07, duration: 0.7 }, 0.45)
        .to(rise, { opacity: 1, y: 0, stagger: 0.25, duration: 0.6 }, 1.2)
        .to({}, { duration: 0.8 }); // hold
    } else {
      liteWords($('.wh__text', scene), false);
      liteReveal([frame, kick, ...rise], scene, false);
    }
  },

  /* 02 — EDUCATION (red scene) ------------------------------------------- */
  education(scene, { full, lite, reduce }) {
    const rows = $$('.ed__row', scene), line = $('.ed__line', scene), head = $$('.ed__head .wi', scene);
    if (reduce) return;
    if (full) {
      gsap.set(head, { yPercent: 115 });
      gsap.set(rows, { opacity: 0, x: 60 });
      gsap.set(line, { scaleX: 0 });
      const tl = gsap.timeline({ defaults: { ease: 'power2.out' }, scrollTrigger: { trigger: scene.parentNode, start: 'top top', end: `+=${60 + rows.length * 55}%`, scrub: 0.6, pin: scene, anticipatePin: 1 } });
      tl.to(head, { yPercent: 0, stagger: 0.06, duration: 0.7 }, 0);
      rows.forEach((r, k) => {
        tl.to(r, { opacity: 1, x: 0, duration: 0.8 }, 0.7 + k * 0.9);
        if (k) tl.to(rows[k - 1], { opacity: 0.45, duration: 0.5 }, 0.7 + k * 0.9);
      });
      tl.to(line, { scaleX: 1, ease: 'none', duration: rows.length * 0.9 }, 0.7).to({}, { duration: 0.5 });
    } else {
      liteWords($('.ed__head', scene), false);
      liteReveal(rows, scene, false);
    }
  },

  /* 03 — DEVELOPMENT JOURNEY ---------------------------------------------- */
  journey(scene, { full, lite, reduce }) {
    const rows = $$('.jr__row', scene), wordsEl = $$('.jw', scene), lead = $$('.jr__lead .wi', scene);
    if (reduce) { wordsEl.forEach((w) => w.classList.add('lit')); return; }
    if (full) {
      gsap.set(rows, { opacity: 0.28 });
      gsap.set(lead, { yPercent: 115 });
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: scene.parentNode, start: 'top top', end: `+=${90 + wordsEl.length * 11}%`, scrub: 0.6, pin: scene, anticipatePin: 1 } });
      tl.to(lead, { yPercent: 0, stagger: 0.04, duration: 0.5, ease: 'power3.out' }, 0);
      let at = 0.6;
      rows.forEach((row) => {
        const ws = $$('.jw', row);
        tl.to(row, { opacity: 1, duration: 0.4 }, at);
        tl.to(ws, { color: '#F4EFE5', stagger: 0.28, duration: 0.5 }, at + 0.1);
        at += 0.4 + ws.length * 0.28;
        tl.to(row, { opacity: 0.42, duration: 0.4 }, at);
      });
      tl.to(rows, { opacity: 1, duration: 0.5 }, at + 0.2).to({}, { duration: 0.6 });
    } else {
      liteWords($('.jr__head', scene), false);
      rows.forEach((row) => {
        const ws = $$('.jw', row);
        gsap.set(row, { opacity: 0.3 });
        ScrollTrigger.create({ trigger: row, start: 'top 82%', once: true, onEnter: () => { gsap.to(row, { opacity: 1, duration: 0.6 }); ws.forEach((w, k) => setTimeout(() => w.classList.add('lit'), k * 110)); } });
      });
    }
  },

  /* 04 — BUILDING REAL PRODUCTS ------------------------------------------- */
  products(scene, { full, lite, reduce }) {
    const panels = $$('.pr__panel', scene), track = $('.pr__track', scene), tints = $$('.pr__tints span', scene);
    const count = $('.pr__count b', scene), n = panels.length;
    if (!n) return;
    if (full) {
      const paint = (p) => {
        const pos = p * (n - 1);
        panels.forEach((el, i) => {
          const d = i - pos, a = Math.min(Math.abs(d), 1.4);
          const dev = $('.pr__device', el), txt = $('.pr__text', el);
          dev.style.transform = `perspective(1500px) rotateY(${(-d * 20).toFixed(2)}deg) rotateX(${(a * 5).toFixed(2)}deg) translateX(${(d * 70).toFixed(1)}px) scale(${(1 - a * 0.14).toFixed(3)})`;
          el.style.opacity = String(Math.max(0, 1 - a * 1.3).toFixed(3));
          txt.style.transform = `translateX(${(d * -40).toFixed(1)}px)`;
        });
        tints.forEach((el, i) => { el.style.opacity = String(Math.max(0, 1 - Math.abs(i - pos)).toFixed(3)); });
        count.textContent = pad2(Math.min(n, Math.round(pos) + 1));
      };
      paint(0);
      gsap.to(track, {
        x: () => -(track.scrollWidth - $('.pr__view', scene).clientWidth), ease: 'none',
        scrollTrigger: { trigger: scene.parentNode, start: 'top top', end: () => `+=${Math.round((n - 1) * innerWidth * 0.85 + innerHeight * 0.4)}`, scrub: 0.7, pin: scene, anticipatePin: 1, invalidateOnRefresh: true, onUpdate: (s) => paint(s.progress) },
      });
    } else {
      // lightweight: stacked panels, simple reveal, no 3D
      tints.forEach((el, i) => { el.style.opacity = i === 0 ? '1' : '0'; });
      if (!reduce) panels.forEach((el) => {
        const items = [$('.pr__text', el), $('.pr__device', el)];
        gsap.set(items, { opacity: 0, y: 36 });
        ScrollTrigger.create({ trigger: el, start: 'top 82%', once: true, onEnter: () => gsap.to(items, { opacity: 1, y: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out' }) });
      });
    }
  },

  /* 05 — ACHIEVEMENTS ----------------------------------------------------- */
  achievements(scene, { full, lite, reduce }) {
    const items = $$('.ac__item', scene), line = $('.ac__line', scene), head = $$('.ac__head .wi', scene);
    if (reduce) return;
    gsap.set(head, { yPercent: 115 });
    ScrollTrigger.create({ trigger: $('.ac__head', scene), start: 'top 78%', once: true, onEnter: () => gsap.to(head, { yPercent: 0, stagger: 0.05, duration: 0.8, ease: 'power4.out' }) });
    gsap.set(items, { opacity: 0, y: 40 });
    ScrollTrigger.batch(items, { start: 'top 86%', once: true, onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out' }) });
    gsap.fromTo(line, { scaleY: 0 }, { scaleY: 1, ease: 'none', transformOrigin: 'top', scrollTrigger: { trigger: $('.ac__list', scene), start: 'top 70%', end: 'bottom 70%', scrub: true } });
  },

  /* 06 — WHAT I AM BUILDING NOW ------------------------------------------- */
  now(scene, { full, lite, reduce }) {
    const lines = $$('.nw__line', scene), glow = $('.nw__glow', scene);
    if (reduce) return;
    if (full) {
      gsap.set(lines, { opacity: 0.16, x: 0 });
      gsap.set(glow, { opacity: 0.4, scale: 0.9 });
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: scene.parentNode, start: 'top top', end: `+=${50 + lines.length * 42}%`, scrub: 0.6, pin: scene, anticipatePin: 1 } });
      tl.to(glow, { opacity: 1, scale: 1.25, duration: lines.length }, 0);
      lines.forEach((l, k) => {
        tl.to(l, { opacity: 1, x: 24, duration: 0.5, ease: 'power2.out' }, k)
          .to($('u', l), { scaleX: 1, duration: 0.5 }, k);
        if (k) tl.to(lines[k - 1], { opacity: 0.34, x: 0, duration: 0.5 }, k);
      });
      tl.to({}, { duration: 0.6 });
    } else {
      liteReveal(lines, scene, false);
      lines.forEach((l) => ScrollTrigger.create({ trigger: l, start: 'top 70%', once: true, onEnter: () => gsap.to($('u', l), { scaleX: 1, duration: 0.9, ease: 'power3.out' }) }));
    }
  },

  /* 07 — ENDING ----------------------------------------------------------- */
  ending(scene, { full, lite, reduce }) {
    const portrait = $('.en__portrait', scene), w = $$('.en__line .wi', scene), bar = $('.en__bar', scene), cta = $('.en__cta', scene), k = $('.en__k', scene);
    if (reduce) return;
    if (full) {
      gsap.set(portrait, { scale: 2.4, opacity: 0.0 });
      gsap.set(w, { yPercent: 115 });
      gsap.set(bar, { scaleX: 0 });
      gsap.set([cta, k], { opacity: 0, y: 24 });
      const tl = gsap.timeline({ defaults: { ease: 'power2.out' }, scrollTrigger: { trigger: scene.parentNode, start: 'top top', end: '+=125%', scrub: 0.7, pin: scene, anticipatePin: 1 } });
      tl.to(portrait, { opacity: 1, duration: 0.5 }, 0)
        .to(portrait, { scale: 1, duration: 2, ease: 'power2.inOut' }, 0)     // cinematic zoom-out
        .to(k, { opacity: 1, y: 0, duration: 0.5 }, 0.8)
        .to(w, { yPercent: 0, stagger: 0.07, duration: 0.8 }, 1)
        .to(bar, { scaleX: 1, duration: 0.8, ease: 'power3.inOut' }, 1.8)
        .to(cta, { opacity: 1, y: 0, duration: 0.6 }, 2.2)
        .to({}, { duration: 0.6 });
    } else {
      gsap.set(portrait, { scale: 1.5, opacity: 0.4 });
      gsap.to(portrait, { scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: scene, start: 'top 80%', end: 'center center', scrub: true } });
      liteWords(scene, false);
      liteReveal([k, cta], scene, false);
      gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: 1, ease: 'power3.inOut', scrollTrigger: { trigger: bar, start: 'top 90%', once: true } });
    }
  },

  custom(scene, { full, lite, reduce }) {
    if (reduce) return;
    liteWords(scene, false);
    liteReveal($$('.rise, .cu__img', scene), scene, false);
  },
};

/* ------------------------------------------------------------------ lifecycle */

function finish() {
  if (finished) return;
  finished = true;
  opts.onComplete();
}

export function mountStory(options) {
  unmountStory();
  opts = options;
  finished = false;
  rootEl = $('#story-root');
  build(opts.content);
  // restore scroll position when rebuilding (language switch / live content update)
  animate(opts.content);
  if (typeof opts.restore === 'number') {
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - innerHeight;
      scrollTo(0, Math.max(0, opts.restore * max));
      ScrollTrigger.update();
    });
  } else scrollTo(0, 0);
}

export function storyScrollRatio() {
  const max = document.documentElement.scrollHeight - innerHeight;
  return max > 0 ? scrollY / max : 0;
}

export function unmountStory() {
  clearTimeout(imgTimer);
  if (mm) { mm.revert(); mm = null; }
  ScrollTrigger.getAll().forEach((s) => s.kill());
  if (rootEl) rootEl.innerHTML = '';
  document.documentElement.removeAttribute('data-tone');
  setProgress(0);
}
