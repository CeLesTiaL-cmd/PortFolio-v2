"""End-to-end smoke tests (Playwright). Run: npm run build && npx vite preview --port 4173 & python3 tests/e2e.py"""
import sys, json
from playwright.sync_api import sync_playwright
BASE = 'http://localhost:4173/'
fails = []
def check(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name, extra)
    if not cond: fails.append(name)

def run(p, vw, vh, touch, label):
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': vw, 'height': vh}, has_touch=touch, is_mobile=touch)
    pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'fonts.g' not in m.text and 'ERR_' not in m.text else None)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.wait_for_timeout(2500)
    check(f'[{label}] first visit => story mode', pg.evaluate("document.documentElement.dataset.mode") == 'story')
    pg.screenshot(path=f'shots/{label}_00_intro.png')
    total = pg.evaluate("document.documentElement.scrollHeight - innerHeight")
    n = 14
    for i in range(1, n + 1):
        pg.evaluate(f"window.scrollTo(0,{int(total*i/(n+1))})"); pg.wait_for_timeout(700)
        if i in (2, 4, 6, 8, 10, 12): pg.screenshot(path=f'shots/{label}_{i:02d}.png')
    ch = pg.evaluate("document.querySelector('.bar__chapter')?.textContent")
    check(f'[{label}] chapter indicator updates', bool(ch), ch)
    ov = pg.evaluate("document.documentElement.scrollWidth - innerWidth")
    check(f'[{label}] no horizontal overflow in story', ov <= 1, str(ov))
    pg.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)"); pg.wait_for_timeout(2500)
    check(f'[{label}] story end => portfolio mode', pg.evaluate("document.documentElement.dataset.mode") == 'site')
    check(f'[{label}] completion persisted', pg.evaluate("localStorage.getItem('story_done')") == '1')
    pg.screenshot(path=f'shots/{label}_site_home.png')
    pg.reload(); pg.wait_for_timeout(1500)
    check(f'[{label}] returning visit => site', pg.evaluate("document.documentElement.dataset.mode") == 'site')
    # menu + navigation
    pg.click('#menu-btn'); pg.wait_for_timeout(900)
    check(f'[{label}] menu opens', pg.evaluate("document.getElementById('menu').classList.contains('open')"))
    pg.screenshot(path=f'shots/{label}_menu.png')
    pg.click('.menu__links a[data-nav=projects]'); pg.wait_for_timeout(900)
    check(f'[{label}] menu -> projects', pg.evaluate("location.hash") == '#projects' and pg.evaluate("document.getElementById('v-projects').classList.contains('on')"))
    pg.screenshot(path=f'shots/{label}_projects.png')
    pg.evaluate("location.hash='#n-how-this-notebook-is-built'"); pg.wait_for_timeout(900)
    check(f'[{label}] note detail renders', 'notebook' in pg.inner_text('#v-note h1').lower() and pg.locator('#v-note .prose h2').count() >= 2)
    pg.evaluate("location.hash='#p-stacks'"); pg.wait_for_timeout(900)
    check(f'[{label}] project detail renders', 'stacks' in pg.inner_text('#v-project h1').lower())
    pg.screenshot(path=f'shots/{label}_detail.png', full_page=True)
    for v in ['about', 'skills', 'notes', 'achievements', 'contact']:
        pg.evaluate(f"location.hash='#{v}'"); pg.wait_for_timeout(700)
        check(f'[{label}] view {v}', pg.evaluate(f"document.getElementById('v-{v}').classList.contains('on')"))
        ov = pg.evaluate("document.documentElement.scrollWidth - innerWidth")
        check(f'[{label}] {v} no h-overflow', ov <= 1, str(ov))
    # contact validation
    pg.evaluate("location.hash='#contact'"); pg.wait_for_timeout(500)
    pg.click('#contact-form button[type=submit]'); pg.wait_for_timeout(300)
    check(f'[{label}] contact validation', pg.inner_text('[data-err=name]') != '')
    # language + theme
    pg.evaluate("document.querySelector('#bar [data-lang=bn]').click()"); pg.wait_for_timeout(600)
    check(f'[{label}] bengali', pg.evaluate("document.documentElement.lang") == 'bn' and 'যোগাযোগ' in pg.inner_text('#v-contact h1'))
    pg.evaluate("document.getElementById('theme-btn').click()"); pg.wait_for_timeout(300)
    check(f'[{label}] theme toggles', pg.evaluate("document.documentElement.dataset.theme") in ('dark', 'light'))
    pg.evaluate("location.hash='#home'"); pg.wait_for_timeout(1500)
    pg.screenshot(path=f'shots/{label}_home_bn_dark.png')
    # replay
    pg.click('#menu-btn'); pg.wait_for_timeout(700); pg.click('#menu-replay'); pg.wait_for_timeout(2000)
    check(f'[{label}] replay story', pg.evaluate("document.documentElement.dataset.mode") == 'story')
    pg.click('#skip-story'); pg.wait_for_timeout(1000)
    check(f'[{label}] skip story', pg.evaluate("document.documentElement.dataset.mode") == 'site')
    check(f'[{label}] no console errors', not errs, json.dumps(errs[:3]))
    b.close()

with sync_playwright() as p:
    run(p, 1440, 900, False, 'desktop')
    run(p, 390, 844, True, 'mobile')
print('\nFAILED:', fails if fails else 'none'); sys.exit(1 if fails else 0)
