from playwright.sync_api import sync_playwright
from pathlib import Path
import os
# Run from the repository root with Playwright Chromium installed.
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 a=b.new_page(viewport={'width':360,'height':740})
 a.set_default_timeout(2500)
 errors=[]
 a.on('pageerror',lambda e:errors.append(e))
 a.goto(Path('index.html').resolve().as_uri())
 a.click('[data-family=book]')
 a.click('[data-sticker=bunny-bag]')
 a.wait_for_timeout(450)
 assert a.locator('[data-sticker]').count()==3
 a.click('.foil')
 a.wait_for_timeout(450)
 assert '入园' in a.locator('.reverse').inner_text()
 assert a.locator('.turned').count()==1
 a.keyboard.press('Escape')
 a.evaluate("""()=>{v.demo=false;v.me.reports=[{day:1,tasks:['分享','画画','搭积木','午睡','安慰']}];v.day=2;v.me.done=['分享'];}""")
 # Account change resets navigation on next redraw.
 a.evaluate('draw()')
 a.click('[data-family=book]')
 assert a.locator('[data-sticker]').count()==6
 a.wait_for_function("Array.from(document.querySelectorAll('.keepsakes img')).every(i=>i.naturalWidth===512)")
 a.click('[data-sticker=picnic-duo]')
 assert '第 2 园日' in a.locator('.reverse').text_content()
 a.mouse.move(145,320);a.mouse.down();a.mouse.move(220,320);a.mouse.up()
 assert '--glint' in a.locator('.foil').get_attribute('style')
 assert not a.locator('.turned').count()
 assert not errors,errors
 print('PASS: sticker activity dates, assets, flip and drag')
