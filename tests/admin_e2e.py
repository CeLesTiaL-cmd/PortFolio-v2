"""Admin + CMS integration test against the in-memory mock (run via tests/run_admin_test.sh)."""
import sys, struct, zlib
from playwright.sync_api import sync_playwright
BASE='http://localhost:4174/'
fails=[]
def check(n,c,e=''):
    print(('PASS ' if c else 'FAIL ')+n,e)
    if not c: fails.append(n)
def png(path):
    raw=b''.join(b'\x00'+b'\xe5\x09\x14'*8 for _ in range(8))
    def ch(t,d): c=struct.pack('>I',len(d))+t+d; return c+struct.pack('>I',zlib.crc32(t+d))
    open(path,'wb').write(b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',8,8,8,2,0,0,0))+ch(b'IDAT',zlib.compress(raw))+ch(b'IEND',b''))
png('/tmp/t.png'); open('/tmp/bad.exe','wb').write(b'MZ')
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':1300,'height':900}); pg=ctx.new_page()
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('dialog',lambda d:d.accept())
    pg.goto(BASE+'admin.html'); pg.wait_for_selector('#em')
    pg.fill('#em','admin@test.dev'); pg.fill('#pw','wrong'); pg.click('button[type=submit]'); pg.wait_for_timeout(600)
    check('wrong password rejected', 'Invalid' in pg.inner_text('.msg'))
    pg.fill('#pw','correct-horse'); pg.click('button[type=submit]'); pg.wait_for_selector('.side',timeout=5000)
    check('login works', pg.is_visible('.side'))
    pg.reload(); pg.wait_for_selector('.side',timeout=5000); check('session persists on refresh', True)
    pg.goto(BASE+'admin.html#import'); pg.wait_for_selector('text=Import starter content'); pg.click('button:has-text("Import starter content")'); pg.wait_for_timeout(1500)
    log=pg.inner_text('.log'); check('starter import', '✓ projects' in log and '✓ story_chapters' in log and '✓ notes' in log and '✗' not in log, log.replace('\n',' | ')[:200])
    pg.goto(BASE+'admin.html#projects'); pg.wait_for_selector('.rows'); check('projects listed', pg.locator('.rows li').count()>=13, str(pg.locator('.rows li').count()))
    # create project
    pg.goto(BASE+'admin.html#projects/new'); pg.wait_for_selector('#f_name')
    pg.fill('#f_name','Test Product'); pg.fill('#f_slug','test-product'); pg.locator('.fld--bitext input').first.fill('A test summary')
    pg.fill('#f_live_url','https://example.com'); pg.fill('#f_tech','React, Node.js')
    pg.set_input_files('.imgfld input[type=file]','/tmp/t.png'); pg.wait_for_timeout(800)
    check('image upload', 'projects/' in pg.input_value('#f_cover'), pg.input_value('#f_cover'))
    pg.set_input_files('.imgfld input[type=file]','/tmp/bad.exe'); pg.wait_for_timeout(500)
    check('bad file type rejected', pg.locator('#toast.bad').count()==1)
    pg.fill('#f_slug','Bad Slug!'); pg.click('button:has-text("Save")'); pg.wait_for_timeout(300)
    check('slug validation', pg.locator('#toast.bad').count()==1)
    pg.fill('#f_slug','test-product'); pg.check('#f_published'); pg.click('button:has-text("Save")'); pg.wait_for_timeout(1200)
    check('project created (editor opens)', '#projects/' in pg.url and 'new' not in pg.url, pg.url)
    # public site shows it
    pub=ctx.new_page(); pub.add_init_script("localStorage.setItem('story_done','1')"); pub.goto(BASE+'#projects'); pub.wait_for_timeout(2500)
    check('public site shows new admin project', 'Test Product' in pub.inner_text('#v-projects'))
    # edit + unpublish
    pg.goto(BASE+'admin.html#projects'); pg.wait_for_selector('.rows')
    pg.locator('.rows li', has_text='Test Product').locator('button.pill').click(); pg.wait_for_timeout(800)
    pub.reload(); pub.wait_for_timeout(2000); pub.evaluate("localStorage.removeItem('pf_content_v1')"); pub.reload(); pub.wait_for_timeout(2500)
    # draft rows are not served by real RLS; mock doesn't filter, so only check admin state flipped
    check('unpublish toggles to Draft', 'draft' in pg.locator('.rows li', has_text='Test Product').inner_text().lower(), pg.locator('.rows li', has_text='Test Product').inner_text().replace(chr(10),' '))
    # reorder
    first=pg.locator('.rows li').first.locator('.rowmain a').inner_text()
    pg.locator('.rows li').first.locator('button[aria-label="Move down"]').click(); pg.wait_for_timeout(1200)
    check('reorder works', pg.locator('.rows li').nth(1).locator('.rowmain a').inner_text()==first)
    # story chapter edit reflects in story
    pg.goto(BASE+'admin.html#story_chapters'); pg.wait_for_selector('.rows'); pg.locator('.rows li').nth(7).locator('.rowmain a').click(); pg.wait_for_selector('#f_key')
    pg.locator('.fld--bitextarea textarea').first.fill('EDITED ENDING LINE FROM ADMIN'); pg.click('button:has-text("Save")'); pg.wait_for_timeout(800)
    st=ctx.new_page(); st.goto(BASE); st.wait_for_timeout(2500); st.evaluate("localStorage.removeItem('story_done')"); st.reload(); st.wait_for_timeout(3000)
    check('story chapter edit appears in story', 'EDITED ENDING LINE' in st.evaluate("document.querySelector('#sc-ending')?.textContent||''"))
    # notes: create via admin, appears on public site
    pg.goto(BASE+'admin.html#notes/new'); pg.wait_for_selector('#f_slug')
    pg.locator('.fld--bitext input').first.fill('Admin Test Note'); pg.fill('#f_slug','admin-test-note')
    pg.locator('.fld--bitextarea textarea').nth(2).fill('## Heading\n\nHello **world**'); pg.check('#f_published'); pg.click('button:has-text("Save")'); pg.wait_for_timeout(1200)
    check('note created via admin', '#notes/' in pg.url and 'new' not in pg.url, pg.url)
    nt=ctx.new_page(); nt.add_init_script("localStorage.setItem('story_done','1')"); nt.goto(BASE+'#notes'); nt.wait_for_timeout(2500)
    check('public Notes page lists admin note', 'Admin Test Note' in nt.inner_text('#v-notes'))
    nt.goto(BASE+'#n-admin-test-note'); nt.reload(); nt.wait_for_timeout(2000)
    check('note body renders markdown', nt.locator('#v-note .prose strong').count()==1)
    # settings + profile save
    pg.goto(BASE+'admin.html#settings'); pg.wait_for_selector('#f_site_title'); pg.fill('#f_site_title','New Title'); pg.click('button:has-text("Save")'); pg.wait_for_timeout(600)
    check('settings save', pg.locator('#toast.show:not(.bad)').count()==1)
    pg.goto(BASE+'admin.html#profile'); pg.wait_for_selector('#f_name'); pg.click('button:has-text("Save")'); pg.wait_for_timeout(600)
    check('profile save', pg.locator('#toast.show:not(.bad)').count()==1)
    pg.goto(BASE+'admin.html#dashboard'); pg.wait_for_selector('.stats'); check('dashboard renders', pg.locator('.stat').count()>=5)
    pg.click('text=Sign out'); pg.wait_for_selector('#em',timeout=5000); check('logout', True)
    check('no JS errors', not errs, str(errs[:2]))
    b.close()
print('FAILED:',fails or 'none'); sys.exit(1 if fails else 0)
