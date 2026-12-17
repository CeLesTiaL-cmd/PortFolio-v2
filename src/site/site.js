/** Normal portfolio mode: hash-routed views rendered from the content layer. */
import { $, $$, esc, safeUrl } from '../lib/util.js';
import { t, L, LA, getLang, digits, locale } from '../lib/i18n.js';
import { getContent, mediaUrl, mainProjects, otherProjects, portraitCut } from '../lib/content.js';
import { renderMd } from '../lib/md.js';
import { ico, SVG, brand } from '../lib/icons.js';
import { observeReveals, initMagnetic } from '../lib/fx.js';
import { setActiveNav, closeMenu } from '../shell.js';
import { initContact } from './contact.js';

const NAV = ['home', 'about', 'skills', 'projects', 'notes', 'achievements', 'contact'];
let tickTimer = 0;
let current = null;

const statusPill = (p) => `<span class="pill pill--${esc(p.status)}">${esc(t('status_' + p.status))}</span>`;
const NUM = { about_title: 2, skills_title: 3, projects_title: 4, notes_title: 5, ach_title: 6, contact_title: 7 };
/** Notebook page header: entry number + page + giant title. Same system on every page. */
const title = (key, note = '') => `<div class="hero__meta sec-meta"><span>${esc(t('nb_entry'))} ${String(NUM[key] || 1).padStart(2, '0')}</span><span>${esc(t('nb_page'))} ${String(NUM[key] || 1).padStart(2, '0')} · ${new Date().getFullYear()}</span></div><h1>${esc(t(key))}<span class="dot">.</span></h1>${note ? `<p class="mnote mnote--head">↳ ${esc(note)}</p>` : ''}`;

function cover(p) {
  return p.cover ? `<img src="${esc(mediaUrl(p.cover))}" alt="${esc(p.name)}" width="1400" height="760" loading="lazy" decoding="async">` : `<b aria-hidden="true">${esc(p.name[0] || '·')}</b>`;
}

function card(p, wide = false, i = 0) {
  const fig = `${t('fig')} ${i + 1}`;
  return `<article class="pcard rv ${wide ? 'pcard--wide' : ''}" style="--d:${(i % 3) * 90}ms">
    <a class="pcard__link" href="#p-${esc(p.slug)}" aria-label="${esc(t('details'))}: ${esc(p.name)}"></a>
    <div class="pcard__media">${cover(p)}</div>
    <div class="pcard__body">
      <div class="pcard__top"><span class="mono kicker">${esc(fig)}</span>${statusPill(p)}</div>
      <h3>${esc(p.name)}</h3>
      <p>${esc(L(p.summary))}</p>
      <div class="chips">${(p.tech || []).map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>
      <div class="pcard__actions">
        ${safeUrl(p.live_url) ? `<a class="btn btn--sm" href="${esc(p.live_url)}" target="_blank" rel="noopener noreferrer">${esc(t('live_link'))} ${SVG.arrow}</a>` : ''}
        ${safeUrl(p.github_url) ? `<a class="btn btn--sm btn--ghost" href="${esc(p.github_url)}" target="_blank" rel="noopener noreferrer">${esc(t('repo'))}</a>` : ''}
      </div>
    </div>
  </article>`;
}

function home(c) {
  const p = c.profile, name = (p.name || '').toUpperCase().split(/\s+/);
  const feat = mainProjects(c).slice(0, 3);
  return `<section class="view" id="v-home" aria-label="${esc(t('nav_home'))}">
    <div class="hero" id="hero">
      <div class="wrap hero__meta"><span>${esc(t('nb_book'))} · ${esc(t('nb_no'))} 01</span><span>${esc(t('hero_based'))} ${esc(p.location || '')} · ${new Date().getFullYear()}</span></div>
      <div class="wrap hero__stage">
        <h1 class="hero__name display" aria-label="${esc(p.name)}">${name.map((n) => `<span><b>${esc(n)}</b></span>`).join('')}</h1>
        <div class="hero__portrait"><img src="${esc(portraitCut(p))}" alt="${esc(p.name)}" width="900" height="900" fetchpriority="high"></div>
        <p class="mnote hero__note" aria-hidden="true">${esc(t('mn_author'))}<svg viewBox="0 0 90 60" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 6C30 2 60 14 80 46"/><path d="M68 42l12 5 1-13"/></svg></p>
      </div>
      <div class="wrap hero__foot">
        <ul class="hero__roles">${LA(p.roles).map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
        <div>
          <p class="hero__intro">${esc(LA(p.intro)[0] || '')}</p>
          ${c.settings.available ? `<p class="avail mono kicker" style="margin-top:14px"><i></i>${esc(t('hero_available'))}</p>` : ''}
        </div>
        <div class="hero__cta">
          <a class="btn btn--red" href="#projects" data-magnetic>${esc(t('hero_cta_projects'))} ${SVG.arrow}</a>
          <a class="btn btn--ghost" href="#contact">${esc(t('hero_cta_contact'))}</a>
        </div>
      </div>
      <div class="wrap idx"><span class="kicker">${esc(t('idx_title'))}</span>
        <ul>${[[mainProjects(c).length, 'idx_exp'], [c.achievements.length, 'idx_miles'], [c.skills.length, 'idx_tools'], [c.notes.length, 'idx_notes']].filter((x) => x[0]).map(([n, k]) => `<li><b>${digits(String(n).padStart(2, '0'))}</b> ${esc(t(k))}</li>`).join('')}</ul></div>
      <div class="wrap" style="padding-top:22px"><nav class="soc" aria-label="${esc(t('find_me'))}">${c.socials.map((s) => {
        const b = brand(s.icon).color;
        return `<a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener noreferrer" aria-label="${esc(s.label)}" style="--c:${b || 'var(--text)'};--t:${b ? '#fff' : 'var(--bg)'}">${ico(s.icon)}<span>${esc(s.label)}</span></a>`;
      }).join('')}</nav></div>
    </div>
    ${feat.length ? `<div class="wrap strip">
      <div class="strip__head rv"><h2>${esc(t('hero_selected'))}</h2><a class="btn btn--ghost btn--sm" href="#projects">${esc(t('hero_all'))} ${SVG.arrow}</a></div>
      <div class="pgrid">${feat.map((p, i) => card(p, false, i)).join('')}</div>
    </div>` : ''}
  </section>`;
}

function about(c) {
  const p = c.profile, story = LA(p.story), ints = LA(p.interests);
  return `<section class="view" id="v-about" aria-label="${esc(t('nav_about'))}"><div class="wrap">
    <header class="sec-head">${title('about_title')}<p>${esc(t('about_sub'))}</p></header>
    <div class="about">
      <div class="about__col about__col--sticky rv">
        <p class="about__lead">${esc(L(p.about))}</p>
        <dl class="facts">${(p.facts || []).map((f) => `<div><dt>${esc(L(f.label))}</dt><dd>${esc(L(f.value))}</dd></div>`).join('')}</dl>
      </div>
      <div class="about__col">
        <h2 class="block-title">${esc(t('about_story'))}</h2>
        <div class="story">${story.map((s) => `<p class="rv">${esc(s)}</p>`).join('')}</div>
        <h2 class="block-title">${esc(t('about_interests'))}</h2>
        <div class="chips rv">${ints.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>
        <div class="term rv" aria-label="uptime">
          <div class="term__bar"><i></i><i></i><i></i><span>${esc(t('up_title'))}</span></div>
          <div class="term__body"><p class="term__cmd">$ uptime</p><p>${esc(t('up_live'))}</p>
            <div class="cd4"><div><b id="cd-d">0</b><small>${esc(t('up_days'))}</small></div><div><b id="cd-h">0</b><small>${esc(t('up_hours'))}</small></div><div><b id="cd-m">0</b><small>${esc(t('up_min'))}</small></div><div><b id="cd-s">0</b><small>${esc(t('up_sec'))}</small></div></div>
            <p id="cd-since"></p><p>${esc(t('up_dates', { a: fmtDate(c.settings.created_at), b: fmtDate(c.settings.deployed_at) }))}</p><p class="term__ok">status: operational</p></div>
        </div>
      </div>
    </div></div></section>`;
}
const fmtDate = (d) => { const x = new Date(d); return isNaN(x) ? '' : new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(x); };
function tick() {
  const c = getContent(); const d0 = new Date(c.settings.deployed_at), c0 = new Date(c.settings.created_at);
  if (isNaN(d0) || !$('#cd-d')) return;
  const s = Math.max(0, Math.floor((Date.now() - d0) / 1000)), f = (n, p = 1) => digits(String(n).padStart(p, '0'));
  $('#cd-d').textContent = f(Math.floor(s / 86400)); $('#cd-h').textContent = f(Math.floor(s % 86400 / 3600), 2);
  $('#cd-m').textContent = f(Math.floor(s % 3600 / 60), 2); $('#cd-s').textContent = f(s % 60, 2);
  $('#cd-since').textContent = t('up_since', { d: f(Math.max(0, Math.floor((Date.now() - c0) / 864e5))) });
}

function skills(c) {
  return `<section class="view" id="v-skills" aria-label="${esc(t('nav_skills'))}"><div class="wrap">
    <header class="sec-head">${title('skills_title', t('mn_tools'))}<p>${esc(t('skills_sub'))}</p></header>
    <div class="skill-groups">${c.categories.map((cat, gi) => {
      const items = c.skills.filter((s) => s.category === cat.key);
      if (!items.length) return '';
      const logos = items.filter((s) => s.icon), plain = items.filter((s) => !s.icon);
      return `<div class="skill-group rv"><h2><small>${String(gi + 1).padStart(2, '0')}</small>${esc(L(cat.name))}</h2><div>
        ${logos.length ? `<div class="logos">${logos.map((s) => { const tag = safeUrl(s.url) ? 'a' : 'span'; return `<${tag} class="lg${s.is_new ? ' new' : ''}" ${tag === 'a' ? `href="${esc(s.url)}" target="_blank" rel="noopener noreferrer"` : 'tabindex="0"'} aria-label="${esc(s.name)}" data-n="${esc(s.name)}">${ico(s.icon, true)}</${tag}>`; }).join('')}</div>` : ''}
        ${plain.length ? `<div class="chips" style="margin-top:${logos.length ? 18 : 0}px">${plain.map((s) => `<span class="chip">${esc(s.name)}</span>`).join('')}</div>` : ''}
      </div></div>`;
    }).join('')}</div></div></section>`;
}

function projects(c) {
  const main = mainProjects(c), other = otherProjects(c);
  return `<section class="view" id="v-projects" aria-label="${esc(t('nav_projects'))}"><div class="wrap">
    <header class="sec-head">${title('projects_title')}<p>${esc(t('projects_sub'))}</p></header>
    ${main.length ? `<div class="pgrid">${main.map((p, i) => card(p, i === 0 && main.length > 2, i)).join('')}</div>` : `<p class="state">${esc(t('empty'))}</p>`}
    ${other.length ? `<div class="also"><h2 class="rv">${esc(t('also_built'))}</h2><ul>${other.map((p) => `<li class="rv"><b>${esc(p.name)}</b><p>${esc(L(p.summary))}</p>
      <div class="chips">${(p.tech || []).map((x) => `<span class="chip">${esc(x)}</span>`).join('')}${safeUrl(p.github_url) ? `<a class="btn btn--sm btn--ghost" href="${esc(p.github_url)}" target="_blank" rel="noopener noreferrer">${esc(t('repo'))}</a>` : ''}</div></li>`).join('')}</ul></div>` : ''}
  </div></section>`;
}

function projectDetail(c, p) {
  const all = mainProjects(c), i = all.indexOf(p);
  const nb = (d) => { if (i < 0 || all.length < 2) return ''; const q = all[(i + d + all.length) % all.length]; return `<a class="btn btn--ghost btn--sm" href="#p-${esc(q.slug)}">${d < 0 ? SVG.left.replace('<svg', '<svg width="16" height="16"') : ''}${esc(q.name)}${d > 0 ? SVG.right.replace('<svg', '<svg width="16" height="16"') : ''}</a>`; };
  const host = (u) => { try { return new URL(u).host; } catch { return p.name; } };
  const block = (k, body) => (body ? `<div class="pd__block"><h2>${esc(t(k))}</h2>${body}</div>` : '');
  const hl = LA(p.highlights);
  return `<section class="view" id="v-project"><div class="wrap">
    <a class="back" href="#projects">${SVG.left}${esc(t('back'))}</a>
    <header class="pd__head">${statusPill(p)}<h1>${esc(p.name)}</h1><p>${esc(L(p.summary))}</p></header>
    ${p.cover ? `<p class="mono kicker" style="margin-bottom:10px">${esc(t('fig'))} ${Math.max(1, i + 1)} — ${esc(p.name)}</p><div class="device rv"><div class="device__bar"><i></i><i></i><i></i><span>${esc(host(p.live_url || p.github_url || ''))}</span></div><img src="${esc(mediaUrl(p.cover))}" alt="${esc(p.name)}" width="1400" height="760"></div>` : ''}
    <div class="pd__grid">
      <div>
        ${block('overview', L(p.description) ? `<p>${esc(L(p.description))}</p>` : '')}
        ${block('purpose', L(p.purpose) ? `<p>${esc(L(p.purpose))}</p>` : '')}
        ${block('features', hl.length ? `<ul>${hl.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '')}
        ${block('contribution', L(p.contribution) ? `<p>${esc(L(p.contribution))}</p>` : '')}
      </div>
      <aside class="pd__side">
        <div class="pd__block"><h2>${esc(t('tech'))}</h2><div class="chips">${(p.tech || []).map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div></div>
        ${safeUrl(p.live_url) ? `<a class="btn btn--red" href="${esc(p.live_url)}" target="_blank" rel="noopener noreferrer">${esc(t('live_link'))} ${SVG.arrow}</a>` : `<span class="btn btn--ghost off">${esc(t('soon'))}</span>`}
        ${safeUrl(p.github_url) ? `<a class="btn btn--ghost" href="${esc(p.github_url)}" target="_blank" rel="noopener noreferrer">${esc(t('repo'))} ${SVG.arrow}</a>` : ''}
      </aside>
    </div>
    ${(p.gallery || []).length ? `<h2 class="block-title" style="margin-top:56px">${esc(t('screenshots'))}</h2><div class="shots">${p.gallery.map((g) => `<figure class="rv"><img src="${esc(mediaUrl(g.path))}" alt="${esc(L(g.caption) || p.name)}" loading="lazy" width="1200" height="700">${L(g.caption) ? `<figcaption>${esc(L(g.caption))}</figcaption>` : ''}</figure>`).join('')}</div>` : ''}
    <nav class="pd__nav" aria-label="${esc(t('nav_projects'))}">${nb(-1)}${nb(1)}</nav>
  </div></section>`;
}

const readMin = (txt) => Math.max(1, Math.round(String(txt || '').split(/\s+/).length / 200));
const noteDate = (d) => { const x = new Date(d); return isNaN(x) ? '' : new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(x); };

function notes(c) {
  return `<section class="view" id="v-notes" aria-label="${esc(t('nav_notes'))}"><div class="wrap">
    <header class="sec-head">${title('notes_title', t('mn_notes'))}<p>${esc(t('notes_sub'))}</p></header>
    ${c.notes.length ? `<ol class="nlist">${c.notes.map((n, i) => `<li class="rv" style="--d:${i * 70}ms"><a href="#n-${esc(n.slug)}">
      <time class="mono">${esc(noteDate(n.published_at))}</time>
      <div><h3>${esc(L(n.title))}</h3><p>${esc(L(n.excerpt))}</p>${(n.tags || []).length ? `<div class="chips">${n.tags.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>` : ''}</div>
      <span class="nlist__go" aria-hidden="true">${SVG.arrow}</span></a></li>`).join('')}</ol>` : `<p class="state">${esc(t('notes_empty'))}</p>`}
  </div></section>`;
}

function noteDetail(c, n) {
  const body = L(n.body);
  return `<section class="view" id="v-note"><div class="wrap">
    <a class="back" href="#notes">${SVG.left}${esc(t('note_back'))}</a>
    <article class="note">
      <header class="pd__head"><div class="mono kicker">${esc(noteDate(n.published_at))} · ${digits(readMin(body))} ${esc(t('note_min'))}</div><h1 class="note__title">${esc(L(n.title))}</h1>
        ${L(n.excerpt) ? `<p>${esc(L(n.excerpt))}</p>` : ''}${(n.tags || []).length ? `<div class="chips">${n.tags.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>` : ''}</header>
      ${n.cover ? `<figure class="note__cover"><img src="${esc(mediaUrl(n.cover))}" alt="" loading="lazy"></figure>` : ''}
      <div class="prose">${renderMd(body)}</div>
    </article></div></section>`;
}

function achievements(c) {
  const fmt = (p) => { const m = /^(\d{4})-(\d{2})$/.exec(p || ''); return m ? new Intl.DateTimeFormat(locale(), { month: 'short', year: 'numeric' }).format(new Date(+m[1], +m[2] - 1, 1)) : digits(p || ''); };
  return `<section class="view" id="v-achievements" aria-label="${esc(t('nav_achievements'))}"><div class="wrap">
    <header class="sec-head">${title('ach_title', t('mn_log'))}<p>${esc(t('ach_sub'))}</p></header>
    <ol class="timeline">${c.achievements.map((a) => `<li class="rv"><time>${esc(fmt(a.period))}</time><div><h3>${esc(L(a.title))}</h3><ul>${LA(a.details).map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
      ${a.certificate ? `<p style="margin-top:12px"><a class="btn btn--sm btn--ghost" href="${esc(mediaUrl(a.certificate))}" target="_blank" rel="noopener noreferrer">${esc(t('certificate'))}</a></p>` : ''}</div></li>`).join('')}</ol></div></section>`;
}

function contact(c) {
  const mail = c.settings.contact_email;
  return `<section class="view" id="v-contact" aria-label="${esc(t('nav_contact'))}"><div class="wrap">
    <header class="sec-head">${title('contact_title', t('mn_form'))}<p>${esc(t('contact_sub'))}</p></header>
    <div class="contact">
      <form class="form" id="contact-form" novalidate>
        <div class="field"><label for="f-name">${esc(t('f_name'))}</label><input id="f-name" name="name" autocomplete="name" required maxlength="120"><span class="err" data-err="name" role="alert"></span></div>
        <div class="field"><label for="f-email">${esc(t('f_email'))}</label><input id="f-email" name="email" type="email" autocomplete="email" required maxlength="160"><span class="err" data-err="email" role="alert"></span></div>
        <div class="field"><label for="f-msg">${esc(t('f_message'))}</label><textarea id="f-msg" name="message" rows="5" required maxlength="4000"></textarea><span class="err" data-err="message" role="alert"></span></div>
        <input class="hp" type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true">
        <div><button class="btn btn--red" type="submit" data-magnetic>${esc(t('f_send'))} ${SVG.arrow}</button></div>
        <p class="form__status" id="form-status" role="status" aria-live="polite"></p>
      </form>
      <aside class="contact__side">
        ${mail ? `<div><h2>Email</h2><a class="contact__mail" href="mailto:${esc(mail)}">${esc(mail)}</a></div>` : ''}
        <div><h2>${esc(t('find_me'))}</h2><nav class="soc">${c.socials.map((s) => { const b = brand(s.icon).color; return `<a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener noreferrer" aria-label="${esc(s.label)}" style="--c:${b || 'var(--text)'};--t:${b ? '#fff' : 'var(--bg)'}">${ico(s.icon)}<span>${esc(s.label)}</span></a>`; }).join('')}</nav></div>
      </aside>
    </div></div></section>`;
}

/* ---------- render + router ---------- */
export function renderSite() {
  const c = getContent();
  const host = $('#site');
  host.innerHTML = [home(c), about(c), skills(c), projects(c), '<section class="view" id="v-project"></section>', notes(c), '<section class="view" id="v-note"></section>', achievements(c), contact(c)].join('')
    + `<footer class="foot"><div class="wrap"><span>${esc(c.profile.location || '')}</span><span>© ${new Date().getFullYear()} ${esc(c.profile.name || '')} · ${esc(t('rights'))}</span></div></footer>`;
  initContact(c);
  route(true);
}

const routeName = () => decodeURIComponent(location.hash.slice(1)) || 'home';

export function route(silent = false) {
  const c = getContent();
  let n = routeName();
  if (n === 'journey' || n === 'education') n = 'about';
  let view = n;
  if (n.startsWith('p-')) {
    const p = c.projects.find((x) => 'p-' + x.slug === n);
    if (p) view = 'project'; else view = 'projects';
  } else if (!NAV.includes(n) && !n.startsWith('n-')) view = 'home';
  if (n.startsWith('n-')) {
    const nt = c.notes.find((x) => 'n-' + x.slug === n);
    if (nt) { view = 'note'; const old = $('#v-note'); const was = old.classList.contains('on'); old.outerHTML = noteDetail(c, nt); if (was) $('#v-note').classList.add('on'); } else view = 'notes';
  } else if (n === 'notes' && !c.notes.length) view = 'home';
  if (view === 'project') {
    const p = c.projects.find((x) => 'p-' + x.slug === n);
    const old = $('#v-project'); const wasOn = old.classList.contains('on');
    old.outerHTML = projectDetail(c, p);
    if (wasOn) $('#v-project').classList.add('on');
  }
  const next = $('#v-' + view); if (!next) return;
  const now = $('.view.on');
  closeMenu(false);
  setActiveNav(view === 'project' ? 'projects' : view === 'note' ? 'notes' : view);
  const show = () => {
    $$('.view').forEach((v) => v.classList.remove('on', 'leave'));
    next.classList.add('on');
    if (!silent || view !== 'home') scrollTo(0, 0);
    document.title = (view === 'home' || view === 'project' && !n.startsWith('p-') ? '' : '') + pageTitle(view, n, c);
    $('.hero', next)?.classList.add('ready');
    requestAnimationFrame(() => { observeReveals(next); initMagnetic(next); });
    clearInterval(tickTimer);
    if (view === 'about') { tick(); tickTimer = setInterval(tick, 1000); }
  };
  if (now && now !== next && !silent) { now.classList.add('leave'); setTimeout(show, 180); } else show();
  current = view;
}
function pageTitle(view, n, c) {
  const base = 'Anik Biswas';
  if (view === 'home') return c.settings.site_title || `${base} | Full-stack Developer & Competitive Programmer`;
  if (n.startsWith('n-')) {
    const nt = c.notes.find((x) => 'n-' + x.slug === n);
    if (nt) { view = 'note'; const old = $('#v-note'); const was = old.classList.contains('on'); old.outerHTML = noteDetail(c, nt); if (was) $('#v-note').classList.add('on'); } else view = 'notes';
  } else if (n === 'notes' && !c.notes.length) view = 'home';
  if (view === 'project') { const p = c.projects.find((x) => 'p-' + x.slug === n); return `${p?.name || 'Project'} | ${base}`; }
  if (view === 'note') { const x = c.notes.find((m) => 'n-' + m.slug === n); return `${x ? L(x.title) : 'Note'} | ${base}`; }
  return `${t('nav_' + view)} | ${base}`;
}
export const currentView = () => current;
export function applySeo(c) {
  const s = c.settings;
  const set = (sel, v) => { const el = document.querySelector(sel); if (el && v) el.setAttribute('content', v); };
  set('meta[name="description"]', s.site_description); set('meta[property="og:description"]', s.site_description);
  set('meta[property="og:title"]', s.site_title);
  if (s.og_image) set('meta[property="og:image"]', mediaUrl(s.og_image));
}
