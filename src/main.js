import './styles/base.css';
import './styles/site.css';
import './styles/story.css';
import { $, store, prefersReduced } from './lib/util.js';
import { onLang, t, getLang } from './lib/i18n.js';
import { getContent, subscribe, refresh } from './lib/content.js';
import { initShell, refreshShell, closeMenu, setActiveNav } from './shell.js';
import { renderSite, route, applySeo } from './site/site.js';
import { initCursor, initMagnetic } from './lib/fx.js';
import { onTheme } from './lib/theme.js';

const root = document.documentElement;
const mode = () => root.dataset.mode;
let storyMod = null;
const loadStory = async () => (storyMod ||= await import('./story/story.js'));

async function startStory({ restore } = {}) {
  root.dataset.mode = 'story';
  refreshShell();
  document.title = 'Anik Biswas | Story';
  const s = await loadStory();
  s.mountStory({ content: getContent(), restore, onSkip: () => exitStory(), onComplete: () => exitStory(), onNavigate: (n) => navigate(n) });
  initMagnetic($('#story-root'));
}

/** Leaving the story (skip, finish or direct navigation) always marks it as seen. */
async function exitStory(target) {
  if (mode() !== 'story') return;
  store.set('story_done', '1');
  const s = await loadStory();
  s.unmountStory();
  root.dataset.mode = 'site';
  refreshShell(); closeMenu(false);
  renderSite();
  if (target) location.hash = '#' + target; else if (location.hash && location.hash !== '#home') route(); else history.replaceState(null, '', '#home');
  scrollTo(0, 0);
  $('#site').focus({ preventScroll: true });
}

function navigate(name) {
  closeMenu(false);
  if (mode() === 'story') return exitStory(name);
  if (location.hash === '#' + name) route(); else location.hash = '#' + name;
}

function replayStory() { store.del('story_done'); history.replaceState(null, '', location.pathname); startStory(); }

initShell({ navigate, skipStory: () => exitStory(), replayStory });
initCursor();
$('#skip-main').addEventListener('click', (e) => { e.preventDefault(); (mode() === 'story' ? $('#story-root') : $('#site')).focus?.(); $('#site').focus(); });

addEventListener('hashchange', () => { if (mode() === 'site') route(); });

/* language switch: re-render without breaking navigation or animation state */
onLang(async () => {
  refreshShell();
  if (mode() === 'story') {
    const s = await loadStory();
    startStory({ restore: s.storyScrollRatio() });
  } else renderSite();
});
onTheme(() => {});

/* live content: re-render only when the CMS data actually changed */
subscribe(async () => {
  applySeo(getContent());
  if (mode() === 'site') renderSite();
  else if (scrollY < 120) startStory();
});

/* boot */
applySeo(getContent());
if (mode() === 'story') startStory(); else { renderSite(); }
if (mode() === 'site' && !location.hash) history.replaceState(null, '', '#home');
refresh();
