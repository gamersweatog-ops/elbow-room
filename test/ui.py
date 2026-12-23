import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); pg=b.new_page(viewport={'width':393,'height':852},device_scale_factor=1.5,has_touch=True); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
    pg.goto('file:///root/elbow/dist/index.html'); pg.wait_for_timeout(700); n=0
    def shot(name): pg.wait_for_timeout(320); pg.screenshot(path=f'/tmp/ui_{name}.png')
    shot('home'); pg.click('.seat.s2'); pg.click('.seat.s3'); pg.click('.seat.s3'); shot('home2')
    pg.click('[data-game="blast"]'); shot('sheet'); pg.click('[data-do="close"]'); pg.click('[data-do="settings"]'); shot('settings'); pg.click('[data-do="shut"]'); pg.click('[data-do="styles"]'); shot('styles'); pg.click('[data-do="shut"]'); pg.click('[data-do="party"]'); shot('party')
    print('errors',errs); b.close()
