import sys
from playwright.sync_api import sync_playwright
vw,vh,touch,label=(1440,900,False,'d') if sys.argv[1]=='d' else (390,844,True,'m')
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':vw,'height':vh},has_touch=touch,is_mobile=touch); pg=ctx.new_page()
    pg.goto('http://localhost:4173/'); pg.wait_for_timeout(2500)
    spans=pg.evaluate("[...document.querySelectorAll('.chap')].map(c=>{const r=c.getBoundingClientRect();return [c.dataset.key,r.top+scrollY,r.height]})")
    print(spans)
    for key,top,h in spans:
        for f in (0.3,0.8):
            y=int(top+max(0,(h-vh))*f) if h>vh else int(top)
            pg.evaluate(f"scrollTo(0,{y})"); pg.wait_for_timeout(1400)
            pg.screenshot(path=f'shots/s_{label}_{key}_{int(f*10)}.png')
    b.close()
