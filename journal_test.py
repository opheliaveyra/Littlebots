"""Check the parent journey in the garden or a standalone offline export."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
    for width in [360,1000]:
        a=b.new_page(viewport={'width':width,'height':820})
        a.set_default_timeout(2500)
        errors=[]
        a.on('pageerror',lambda e:errors.append(e))
        a.on('requestfailed',lambda r:errors.append((r.url[:80],r.failure)))
        a.goto(os.getenv('GARDEN_URL') or Path(os.getenv('JOURNAL','index.html')).resolve().as_uri())
        if os.getenv('GARDEN_URL'):a.evaluate('dlg.close()')
        def click(action):
            a.locator('#family [data-'+action+']').first.click()
        click('family=book')
        assert a.locator('.slip').count()
        a.wait_for_function('Array.from(document.images).every(i=>i.naturalWidth>0)')
        if os.getenv('CAPTURE'):a.screenshot(path='/tmp/paper'+str(width)+'.png')
        click('sticker=bunny-bag')
        a.wait_for_function("document.querySelector('.foil img').naturalWidth===512")
        a.wait_for_timeout(350)
        a.click('.foil')
        a.keyboard.press('Escape')
        click('family=family')
        click('go=send')
        a.fill('#letter','一封小信 <b>平安</b>')
        a.click('[data-go=post]')
        assert '<b>平安</b>' in a.inner_text('.home')
        click('family=watch')
        for _ in range(4):click('go=forward')
        click('go=pickup')
        click('go=drop')
        click('family=book')
        assert '第 2 园日' in a.inner_text('.paper nav')
        assert not a.locator('.slip').count()
        click('leaf="1"')
        assert '离园小记' in a.inner_text('.paper')
        assert a.locator('.slip').count()
        click('go=campus')
        a.locator('#atlas .pin').nth(5).click()
        a.click('#atlas .golden')
        a.keyboard.press('Escape')
        assert a.locator('.stampRow .got').count()
        assert a.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors,errors
        a.close()
        print('PASS journal',width)
