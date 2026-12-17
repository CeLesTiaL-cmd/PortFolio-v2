/** Header bar + three-dot menu. Present in BOTH story and portfolio modes so navigation is never locked. */
import { $, $$, esc, safeUrl } from './lib/util.js';
import { t, L, getLang, setLang, onLang } from './lib/i18n.js';
import { SVG, ico } from './lib/icons.js';
import { getTheme, toggleTheme, themeIcon, themeLabel, onTheme } from './lib/theme.js';
import { getContent } from './lib/content.js';

const BASE = ['home', 'about', 'skills', 'projects', 'notes', 'achievements', 'contact'];
/** The Notes tab only appears when at least one note is published. */
export const sections = () => BASE.filter((s) => s !== 'notes' || getContent().notes.length);
let api = {};
let lastFocus = null;
let active = 'home';
let story = { i: 0, n: 0, title: '' };

export function initShell(handlers) {
  api = handlers;
  render();
  onLang(render); onTheme(render);
  document.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') closeMenu();
    if (e.key === 'Tab') trapTab(e);
  });
}

function render() {
  const mode = document.documentElement.dataset.mode;
  const lang = getLang();
  $('#bar-root').innerHTML = `
  <div id="progress" role="progressbar" aria-label="${esc(t('s_progress'))}" aria-valuemin="0" aria-valuemax="100"></div>
  <header id="bar">
    <a class="logo" href="#home" data-nav="home" aria-label="Anik Biswas, ${esc(t('nav_home'))}">Anik<i>.</i></a>
    <div class="bar__story" aria-live="polite">
      <span class="bar__count">${story.n ? String(story.i).padStart(2, '0') + '/' + String(story.n - 1).padStart(2, '0') : ''}</span>
      <span class="ticks" aria-hidden="true">${Array.from({ length: story.n }, (_, k) => `<i class="${k < story.i ? 'done' : k === story.i ? 'on' : ''}"></i>`).join('')}</span>
      <span class="bar__chapter">${esc(story.title)}</span>
    </div>
    <div class="seg" role="group" aria-label="${esc(t('lang'))}">
      <button type="button" data-lang="bn" aria-pressed="${lang === 'bn'}" lang="bn">বাংলা</button>
      <button type="button" data-lang="en" aria-pressed="${lang === 'en'}">EN</button>
    </div>
    <button type="button" class="skipbtn" id="skip-story" data-magnetic>${esc(t('story_skip'))} ${SVG.right.replace('<svg', '<svg width="16" height="16"')}</button>
    <button type="button" class="iconbtn" id="theme-btn" aria-label="${esc(themeLabel())}" title="${esc(themeLabel())}">${themeIcon()}</button>
    <button type="button" class="iconbtn" id="menu-btn" aria-label="${esc(t('menu'))}" aria-haspopup="dialog" aria-expanded="${isOpen()}" aria-controls="menu">${SVG.dots}</button>
  </header>
  <nav class="tabs" aria-label="${esc(t('menu_sections'))}">${sections().map((s, i) => `<a href="#${s}" data-nav="${s}" class="${active === s ? 'on' : ''}" ${active === s ? 'aria-current="page"' : ''}><b>${String(i + 1).padStart(2, '0')}</b>${esc(t('nav_' + s))}</a>`).join('')}</nav>`;

  const c = getContent();
  $('#menu-root').innerHTML = `
  <div id="menu" role="dialog" aria-modal="true" aria-label="${esc(t('menu'))}" class="${isOpen() ? 'open' : ''}">
    <div class="menu__scrim" data-close></div>
    <div class="menu__panel">
      <div class="menu__head"><span class="kicker">${esc(t('menu_sections'))}</span>
        <button type="button" class="iconbtn" id="menu-close" aria-label="${esc(t('menu_close'))}">${SVG.close}</button></div>
      <nav class="menu__links" aria-label="${esc(t('menu_sections'))}">
        ${sections().map((s, i) => `<a href="#${s}" data-nav="${s}" style="--i:${i}" class="${active === s && mode === 'site' ? 'on' : ''}"><span>${String(i + 1).padStart(2, '0')}</span>${esc(t('nav_' + s))}</a>`).join('')}
      </nav>
      <div class="menu__foot">
        <div class="menu__row">
          <div class="seg" role="group" aria-label="${esc(t('lang'))}">
            <button type="button" data-lang="bn" aria-pressed="${lang === 'bn'}" lang="bn">বাংলা</button>
            <button type="button" data-lang="en" aria-pressed="${lang === 'en'}">EN</button>
          </div>
          <button type="button" class="btn btn--ghost btn--sm" id="menu-theme">${getTheme() === 'dark' ? esc(t('theme_to_light')) : esc(t('theme_to_dark'))}</button>
        </div>
        <div class="menu__row">
          ${mode === 'story'
            ? `<button type="button" class="btn btn--ghost btn--sm" id="menu-skip">${esc(t('story_skip'))}</button>`
            : `<button type="button" class="btn btn--ghost btn--sm" id="menu-replay">${esc(t('story_replay'))}</button>`}
          <a class="btn btn--ghost btn--sm" href="./admin.html">${esc(t('admin'))}</a>
          <a class="btn btn--ghost btn--sm" href="./old/">${esc(t('old_site'))}</a>
        </div>
        <div class="menu__soc">${c.socials.map((s) => `<a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener noreferrer" aria-label="${esc(s.label)}">${ico(s.icon)}</a>`).join('')}</div>
      </div>
    </div>
  </div>`;
  bind();
}

function bind() {
  const root = document;
  $$('[data-nav]', $('#bar-root')).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); api.navigate(a.dataset.nav); }));
  $$('[data-nav]', $('#menu-root')).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); closeMenu(false); api.navigate(a.dataset.nav); }));
  $$('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
  $('#skip-story').addEventListener('click', () => api.skipStory());
  $('#theme-btn').addEventListener('click', toggleTheme);
  $('#menu-btn').addEventListener('click', () => openMenu());
  $('#menu-close').addEventListener('click', () => closeMenu());
  $('#menu [data-close]').addEventListener('click', () => closeMenu());
  $('#menu-theme')?.addEventListener('click', toggleTheme);
  $('#menu-skip')?.addEventListener('click', () => { closeMenu(false); api.skipStory(); });
  $('#menu-replay')?.addEventListener('click', () => { closeMenu(false); api.replayStory(); });
}

const isOpen = () => !!document.getElementById('menu')?.classList.contains('open');
export function openMenu() {
  lastFocus = document.activeElement;
  $('#menu').classList.add('open');
  $('#menu-btn').setAttribute('aria-expanded', 'true');
  document.documentElement.style.overflow = 'hidden';
  ['#site', '#story-root'].forEach((s) => $(s)?.setAttribute('inert', ''));
  setTimeout(() => $('#menu-close')?.focus(), 60);
}
export function closeMenu(restore = true) {
  const m = $('#menu'); if (!m) return;
  m.classList.remove('open');
  $('#menu-btn')?.setAttribute('aria-expanded', 'false');
  document.documentElement.style.overflow = '';
  ['#site', '#story-root'].forEach((s) => $(s)?.removeAttribute('inert'));
  if (restore && lastFocus?.focus) lastFocus.focus();
}
function trapTab(e) {
  const f = $$('#menu button, #menu a[href]').filter((el) => el.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

/** Re-render labels (mode switch / language / content change). */
export const refreshShell = render;
export function setActiveNav(name) {
  active = name;
  $$('.tabs a').forEach((a) => { const on = a.dataset.nav === name; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  $$('.menu__links a').forEach((a) => a.classList.toggle('on', a.dataset.nav === name && document.documentElement.dataset.mode === 'site'));
}
/** Story HUD: update the chapter indicator without re-rendering the whole header. */
export function setStoryChapter(i, n, title) {
  story = { i, n, title };
  const bar = $('.bar__story'); if (!bar) return;
  $('.bar__count', bar).textContent = `${String(i).padStart(2, '0')}/${String(n - 1).padStart(2, '0')}`;
  $$('.ticks i', bar).forEach((el, k) => { el.className = k < i ? 'done' : k === i ? 'on' : ''; });
  $('.bar__chapter', bar).textContent = title;
}
export function setProgress(p) { const el = $('#progress'); if (el) { el.style.transform = `scaleX(${p})`; el.setAttribute('aria-valuenow', Math.round(p * 100)); } }
